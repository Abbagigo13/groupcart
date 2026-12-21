import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  createOrderRecord,
  ensurePilotCommunity,
  getActiveOrder,
  getCurrentCommunity,
  getDb,
  getOrderBundle,
  getOrderById,
  joinOrder,
  listOrderMembers,
  setOrderStatus,
  submitOrderPayment,
  verifyOrderPayment,
} from "./db";
import { canTransitionOrderStatus, isOrderStatus } from "../shared/groupcart";

const paymentReference = z.string().trim().min(4).max(240);
const quantity = z.number().int().min(1).max(1000);
const orderStatusInput = z.enum([
  "open",
  "threshold_met",
  "payment_window",
  "finalized",
  "ready_for_pickup",
  "closed",
]);

function isOrganizer(userId: number, order: { organizerUserId: number }) {
  return userId === order.organizerUserId;
}

type OrderBundle = NonNullable<Awaited<ReturnType<typeof getOrderBundle>>>;

function withViewer(bundle: OrderBundle, userId: number) {
  const isOrderOrganizer = isOrganizer(userId, bundle.order);
  const membership = bundle.members.find(member => member.userId === userId) ?? null;
  if (isOrderOrganizer) {
    return { ...bundle, viewer: { isOrganizer: true, membership } };
  }
  return {
    order: bundle.order,
    tiers: bundle.tiers,
    events: bundle.events,
    members: membership ? [membership] : [],
    payments: bundle.payments.filter(payment => membership && payment.orderMemberId === membership.id),
    viewer: { isOrganizer: false, membership },
  };
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  community: router({
    current: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Persistent storage is not available yet." });
      const community = await ensurePilotCommunity(ctx.user.id);
      return community ?? null;
    }),
  }),
  order: router({
    active: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Persistent storage is not available yet." });
      const community = await ensurePilotCommunity(ctx.user.id);
      if (!community) return null;
      const order = await getActiveOrder(community.id);
      if (!order) return null;
      const bundle = await getOrderBundle(order.id);
      return bundle ? withViewer(bundle, ctx.user.id) : null;
    }),
    byId: protectedProcedure.input(z.object({ id: z.number().int().positive() })).query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Persistent storage is not available yet." });
      const bundle = await getOrderBundle(input.id);
      if (!bundle) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
      return withViewer(bundle, ctx.user.id);
    }),
    listMembers: protectedProcedure.input(z.object({ orderId: z.number().int().positive() })).query(async ({ ctx, input }) => {
      const order = await getOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
      if (!isOrganizer(ctx.user.id, order)) throw new TRPCError({ code: "FORBIDDEN", message: "Only the organizer can view the participant ledger." });
      return listOrderMembers(input.orderId);
    }),
    create: protectedProcedure.input(z.object({
      communityId: z.number().int().positive(),
      supplierName: z.string().trim().min(2).max(160),
      productName: z.string().trim().min(2).max(160),
      productDescription: z.string().trim().max(1000).optional(),
      unitLabel: z.string().trim().min(1).max(60),
      minimumQuantity: quantity,
      targetQuantity: quantity,
      orderDeadline: z.coerce.date(),
      pickupLocation: z.string().trim().min(2).max(240),
      pickupWindow: z.string().trim().min(2).max(160),
      tiers: z.array(z.object({
        minimumQuantity: z.number().int().min(0).max(100000),
        pricePerUnitPi: z.string().regex(/^\d+(\.\d{1,8})?$/),
        label: z.string().trim().min(1).max(80),
      })).min(1).max(8),
    })).mutation(async ({ ctx, input }) => {
      if (input.minimumQuantity > input.targetQuantity) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Minimum quantity cannot exceed the target." });
      }
      if (input.orderDeadline.getTime() <= Date.now()) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "The order deadline must be in the future." });
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Persistent storage is not available yet." });
      const community = await getCurrentCommunity(ctx.user.id);
      if (!community || community.id !== input.communityId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You cannot create an order for this community." });
      }
      const id = await createOrderRecord({ ...input, organizerUserId: ctx.user.id });
      return { id };
    }),
    join: protectedProcedure.input(z.object({ orderId: z.number().int().positive(), committedQuantity: quantity })).mutation(async ({ ctx, input }) => {
      const result = await joinOrder({
        orderId: input.orderId,
        userId: ctx.user.id,
        userName: ctx.user.name ?? null,
        committedQuantity: input.committedQuantity,
      });
      if (!result.ok) {
        if (result.reason === "not_found") throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
        if (result.reason === "not_open") throw new TRPCError({ code: "CONFLICT", message: "This order is not open for new commitments." });
        throw new TRPCError({ code: "CONFLICT", message: "The order deadline has passed." });
      }
      return { success: true, committedQuantity: result.committedQuantity } as const;
    }),
    submitPayment: protectedProcedure.input(z.object({
      orderId: z.number().int().positive(),
      amountPi: z.string().regex(/^\d+(\.\d{1,8})?$/),
      transactionReference: paymentReference,
    })).mutation(async ({ ctx, input }) => {
      const result = await submitOrderPayment({
        orderId: input.orderId,
        userId: ctx.user.id,
        amountPi: input.amountPi,
        transactionReference: input.transactionReference,
      });
      if (!result.ok) {
        if (result.reason === "not_found") throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
        if (result.reason === "not_member") throw new TRPCError({ code: "FORBIDDEN", message: "Join the order before submitting payment." });
        throw new TRPCError({ code: "CONFLICT", message: "This order is not accepting payments right now." });
      }
      return { success: true, status: result.status };
    }),
    verifyPayment: protectedProcedure.input(z.object({
      orderId: z.number().int().positive(),
      memberId: z.number().int().positive(),
    })).mutation(async ({ ctx, input }) => {
      const order = await getOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
      if (!isOrganizer(ctx.user.id, order)) throw new TRPCError({ code: "FORBIDDEN", message: "Only the organizer can verify payments." });
      const result = await verifyOrderPayment({ orderId: input.orderId, memberId: input.memberId, actorUserId: ctx.user.id });
      if (!result.ok) {
        if (result.reason === "member_not_found") throw new TRPCError({ code: "NOT_FOUND", message: "Member not found on this order." });
        throw new TRPCError({ code: "CONFLICT", message: "No payment record exists for this member yet." });
      }
      return { success: true } as const;
    }),
    updateStatus: protectedProcedure.input(z.object({
      orderId: z.number().int().positive(),
      status: orderStatusInput,
    })).mutation(async ({ ctx, input }) => {
      const order = await getOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
      if (!isOrganizer(ctx.user.id, order)) throw new TRPCError({ code: "FORBIDDEN", message: "Only the organizer can change the order state." });
      const currentStatus = isOrderStatus(order.status) ? order.status : "draft";
      if (!canTransitionOrderStatus(currentStatus, input.status)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `Cannot move an order from ${currentStatus.replaceAll("_", " ")} to ${input.status.replaceAll("_", " ")}.`,
        });
      }
      await setOrderStatus(input.orderId, ctx.user.id, input.status);
      return { success: true, status: input.status };
    }),
  }),
});

export type AppRouter = typeof appRouter;
