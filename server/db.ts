import { and, asc, desc, eq, ne } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { ENV } from "./_core/env";
import {
  communities,
  InsertUser,
  orderEvents,
  orderMembers,
  orders,
  paymentRecords,
  priceTiers,
  users,
} from "../drizzle/schema";
import { orderAcceptsPayments, type OrderStatus } from "../shared/groupcart";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined || user.openId === ENV.ownerOpenId) {
    values.role = user.role ?? "admin";
    updateSet.role = values.role;
  }
  values.lastSignedIn ??= new Date();
  updateSet.lastSignedIn ??= new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function upsertPiUser(piUser: { uid: string; username?: string }) {
  const openId = `pi:${piUser.uid}`;
  await upsertUser({ openId, name: piUser.username ?? null, loginMethod: "pi", role: "user" });
  return getUserByOpenId(openId);
}

export async function getCurrentCommunity(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(communities).where(eq(communities.organizerUserId, userId)).limit(1);
  return result[0];
}

const seedParticipants = [
  { openId: "seed:ada", name: "Ada M.", quantity: 24, paymentStatus: "verified" as const, reference: "seed-tx-ada" },
  { openId: "seed:kelechi", name: "Kelechi O.", quantity: 28, paymentStatus: "submitted" as const, reference: "seed-tx-kelechi" },
  { openId: "seed:sam", name: "Sam A.", quantity: 20, paymentStatus: "verified" as const, reference: "seed-tx-sam" },
];

function futureDate(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function formatPickupWindow(date: Date) {
  return `${date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })} · 10:00–12:00`;
}

export async function ensurePilotCommunity(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const existing = await getCurrentCommunity(userId);
  if (existing) return existing;

  return db.transaction(async tx => {
    const [communityResult] = await tx.insert(communities).values({
      name: "Lagos Makers Circle",
      slug: `lagos-makers-${userId}`,
      description: "A focused pilot community for clear group orders.",
      organizerUserId: userId,
    });
    const communityId = Number(communityResult.insertId);
    const deadline = futureDate(14);
    const pickupDate = futureDate(18);
    const [orderResult] = await tx.insert(orders).values({
      communityId,
      organizerUserId: userId,
      supplierName: "Kora Supply Co.",
      productName: "Braided USB-C cable",
      productDescription: "Durable 2m cables for the community's shared workshop kits.",
      unitLabel: "cable",
      status: "open",
      minimumQuantity: 50,
      targetQuantity: 100,
      committedQuantity: 72,
      orderDeadline: deadline,
      pickupLocation: "Yaba Community Workshop",
      pickupWindow: formatPickupWindow(pickupDate),
    });
    const orderId = Number(orderResult.insertId);
    await tx.insert(priceTiers).values([
      { orderId, minimumQuantity: 0, pricePerUnitPi: "2.80", label: "Starter" },
      { orderId, minimumQuantity: 50, pricePerUnitPi: "2.40", label: "Circle" },
      { orderId, minimumQuantity: 80, pricePerUnitPi: "2.10", label: "Best price" },
    ]);
    await tx.insert(orderEvents).values({
      orderId,
      actorUserId: userId,
      type: "opened",
      message: "Pilot order opened for the community.",
    });

    const now = new Date();
    for (const participant of seedParticipants) {
      const [existingUser] = await tx.select().from(users).where(eq(users.openId, participant.openId)).limit(1);
      let memberUserId = existingUser?.id;
      if (!memberUserId) {
        const [insertedUser] = await tx.insert(users).values({
          openId: participant.openId,
          name: participant.name,
          loginMethod: "seed",
          role: "user",
        });
        memberUserId = Number(insertedUser.insertId);
      }
      const [memberResult] = await tx.insert(orderMembers).values({
        orderId,
        userId: memberUserId,
        committedQuantity: participant.quantity,
        paymentStatus: participant.paymentStatus,
        paymentReference: participant.reference,
      });
      await tx.insert(paymentRecords).values({
        orderId,
        orderMemberId: Number(memberResult.insertId),
        amountPi: (participant.quantity * 2.4).toFixed(2),
        provider: "pi",
        status: participant.paymentStatus,
        transactionReference: participant.reference,
        submittedAt: now,
        verifiedAt: participant.paymentStatus === "verified" ? now : null,
        notes: "Seeded pilot participant record.",
      });
      await tx.insert(orderEvents).values({
        orderId,
        actorUserId: memberUserId,
        type: "member_joined",
        message: `${participant.name} committed ${participant.quantity} cables.`,
      });
    }

    await tx.insert(orderEvents).values({
      orderId,
      actorUserId: userId,
      type: "payment_submitted",
      message: "Kelechi O. submitted a payment reference and is waiting for verification.",
    });

    return (await tx.select().from(communities).where(eq(communities.id, communityId)).limit(1))[0];
  });
}

export async function getActiveOrder(communityId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(orders)
    .where(and(eq(orders.communityId, communityId), ne(orders.status, "closed")))
    .orderBy(desc(orders.updatedAt))
    .limit(1);
  return result[0];
}

export async function getOrderById(orderId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  return order;
}

export async function getOrderMember(orderId: number, userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const [member] = await db
    .select()
    .from(orderMembers)
    .where(and(eq(orderMembers.orderId, orderId), eq(orderMembers.userId, userId)))
    .limit(1);
  return member;
}

export async function listOrderMembers(orderId: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({ member: orderMembers, userName: users.name })
    .from(orderMembers)
    .leftJoin(users, eq(orderMembers.userId, users.id))
    .where(eq(orderMembers.orderId, orderId))
    .orderBy(desc(orderMembers.joinedAt));
  return rows.map(row => ({ ...row.member, userName: row.userName ?? "Member" }));
}

export async function getOrderBundle(orderId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return undefined;
  const tiers = await db
    .select()
    .from(priceTiers)
    .where(eq(priceTiers.orderId, orderId))
    .orderBy(asc(priceTiers.minimumQuantity));
  const memberRows = await db
    .select({ member: orderMembers, userName: users.name })
    .from(orderMembers)
    .leftJoin(users, eq(orderMembers.userId, users.id))
    .where(eq(orderMembers.orderId, orderId))
    .orderBy(desc(orderMembers.joinedAt));
  const members = memberRows.map(row => ({ ...row.member, userName: row.userName ?? "Member" }));
  const events = await db
    .select()
    .from(orderEvents)
    .where(eq(orderEvents.orderId, orderId))
    .orderBy(desc(orderEvents.createdAt));
  const payments = await db
    .select()
    .from(paymentRecords)
    .where(eq(paymentRecords.orderId, orderId))
    .orderBy(desc(paymentRecords.createdAt));
  return { order, tiers, members, events, payments };
}

export async function addOrderEvent(orderId: number, actorUserId: number | null, type: string, message: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(orderEvents).values({ orderId, actorUserId, type, message });
}

export type CreateOrderRecordInput = {
  communityId: number;
  organizerUserId: number;
  supplierName: string;
  productName: string;
  productDescription?: string;
  unitLabel: string;
  minimumQuantity: number;
  targetQuantity: number;
  orderDeadline: Date;
  pickupLocation: string;
  pickupWindow: string;
  tiers: { minimumQuantity: number; pricePerUnitPi: string; label: string }[];
};

export async function createOrderRecord(input: CreateOrderRecordInput) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.transaction(async tx => {
    const [orderResult] = await tx.insert(orders).values({
      communityId: input.communityId,
      organizerUserId: input.organizerUserId,
      supplierName: input.supplierName,
      productName: input.productName,
      productDescription: input.productDescription,
      unitLabel: input.unitLabel,
      status: "draft",
      minimumQuantity: input.minimumQuantity,
      targetQuantity: input.targetQuantity,
      orderDeadline: input.orderDeadline,
      pickupLocation: input.pickupLocation,
      pickupWindow: input.pickupWindow,
    });
    const orderId = Number(orderResult.insertId);
    await tx.insert(priceTiers).values(input.tiers.map(tier => ({ orderId, ...tier })));
    await tx.insert(orderEvents).values({
      orderId,
      actorUserId: input.organizerUserId,
      type: "created",
      message: "Draft order created.",
    });
    return orderId;
  });
}

export type JoinOrderResult =
  | { ok: true; committedQuantity: number }
  | { ok: false; reason: "not_found" | "not_open" | "deadline_passed" };

export async function joinOrder(input: {
  orderId: number;
  userId: number;
  userName: string | null;
  committedQuantity: number;
}): Promise<JoinOrderResult> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, input.orderId)).limit(1);
    if (!order) return { ok: false, reason: "not_found" };
    if (order.status !== "open") return { ok: false, reason: "not_open" };
    if (order.orderDeadline.getTime() < Date.now()) return { ok: false, reason: "deadline_passed" };
    const [existing] = await tx
      .select()
      .from(orderMembers)
      .where(and(eq(orderMembers.orderId, input.orderId), eq(orderMembers.userId, input.userId)))
      .limit(1);
    const previousQuantity = existing?.committedQuantity ?? 0;
    if (existing) {
      await tx
        .update(orderMembers)
        .set({ committedQuantity: input.committedQuantity, updatedAt: new Date() })
        .where(eq(orderMembers.id, existing.id));
    } else {
      await tx.insert(orderMembers).values({
        orderId: input.orderId,
        userId: input.userId,
        committedQuantity: input.committedQuantity,
      });
    }
    const nextCommitted = Math.max(0, order.committedQuantity - previousQuantity + input.committedQuantity);
    await tx.update(orders).set({ committedQuantity: nextCommitted, updatedAt: new Date() }).where(eq(orders.id, input.orderId));
    await tx.insert(orderEvents).values({
      orderId: input.orderId,
      actorUserId: input.userId,
      type: "member_joined",
      message: `${input.userName ?? "A member"} committed ${input.committedQuantity} ${order.unitLabel}s.`,
    });
    return { ok: true, committedQuantity: input.committedQuantity };
  });
}

export type SubmitOrderPaymentResult =
  | { ok: true; status: "submitted" | "verified" }
  | { ok: false; reason: "not_found" | "not_member" | "not_accepting_payments" };

export async function submitOrderPayment(input: {
  orderId: number;
  userId: number;
  amountPi: string;
  transactionReference: string;
}): Promise<SubmitOrderPaymentResult> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, input.orderId)).limit(1);
    if (!order) return { ok: false, reason: "not_found" };
    if (!orderAcceptsPayments(order.status)) return { ok: false, reason: "not_accepting_payments" };
    const [member] = await tx
      .select()
      .from(orderMembers)
      .where(and(eq(orderMembers.orderId, input.orderId), eq(orderMembers.userId, input.userId)))
      .limit(1);
    if (!member) return { ok: false, reason: "not_member" };
    if (member.paymentStatus === "verified") return { ok: true, status: "verified" };
    await tx
      .update(orderMembers)
      .set({ paymentStatus: "submitted", paymentReference: input.transactionReference, updatedAt: new Date() })
      .where(eq(orderMembers.id, member.id));
    await tx.insert(paymentRecords).values({
      orderId: input.orderId,
      orderMemberId: member.id,
      amountPi: input.amountPi,
      provider: "pi",
      status: "submitted",
      transactionReference: input.transactionReference,
      submittedAt: new Date(),
    });
    await tx.insert(orderEvents).values({
      orderId: input.orderId,
      actorUserId: input.userId,
      type: "payment_submitted",
      message: "A payment reference was submitted and is waiting for verification.",
    });
    return { ok: true, status: "submitted" };
  });
}

export async function setOrderStatus(orderId: number, actorUserId: number, status: OrderStatus) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.transaction(async tx => {
    await tx.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, orderId));
    await tx.insert(orderEvents).values({
      orderId,
      actorUserId,
      type: "status_changed",
      message: `Order moved to ${status.replaceAll("_", " ")}.`,
    });
  });
}

export type VerifyOrderPaymentResult =
  | { ok: true }
  | { ok: false; reason: "member_not_found" | "payment_not_found" };

export async function verifyOrderPayment(input: {
  orderId: number;
  memberId: number;
  actorUserId: number;
}): Promise<VerifyOrderPaymentResult> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.transaction(async tx => {
    const [member] = await tx
      .select()
      .from(orderMembers)
      .where(and(eq(orderMembers.id, input.memberId), eq(orderMembers.orderId, input.orderId)))
      .limit(1);
    if (!member) return { ok: false, reason: "member_not_found" };
    const [payment] = await tx
      .select()
      .from(paymentRecords)
      .where(and(eq(paymentRecords.orderId, input.orderId), eq(paymentRecords.orderMemberId, input.memberId)))
      .orderBy(desc(paymentRecords.createdAt))
      .limit(1);
    if (!payment) return { ok: false, reason: "payment_not_found" };
    if (member.paymentStatus === "verified" && payment.status === "verified") return { ok: true };
    const now = new Date();
    await tx
      .update(orderMembers)
      .set({ paymentStatus: "verified", updatedAt: now })
      .where(eq(orderMembers.id, member.id));
    await tx
      .update(paymentRecords)
      .set({ status: "verified", verifiedAt: now })
      .where(eq(paymentRecords.id, payment.id));
    await tx.insert(orderEvents).values({
      orderId: input.orderId,
      actorUserId: input.actorUserId,
      type: "payment_verified",
      message: "The organizer reviewed and verified a payment record.",
    });
    return { ok: true };
  });
}

export async function recordVerifiedPiPayment(paymentId: string, txid: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  return db.transaction(async tx => {
    const [record] = await tx
      .select()
      .from(paymentRecords)
      .where(eq(paymentRecords.piPaymentId, paymentId))
      .limit(1);
    if (!record) return false;
    const now = new Date();
    const alreadyVerified = record.status === "verified";
    if (!alreadyVerified) {
      await tx
        .update(paymentRecords)
        .set({ status: "verified", transactionReference: txid, transactionId: txid, verifiedAt: now })
        .where(eq(paymentRecords.id, record.id));
    }
    await tx
      .update(orderMembers)
      .set({ paymentStatus: "verified", paymentReference: txid, updatedAt: now })
      .where(eq(orderMembers.id, record.orderMemberId));
    if (!alreadyVerified) {
      await tx.insert(orderEvents).values({
        orderId: record.orderId,
        actorUserId: null,
        type: "payment_verified",
        message: "Pi confirmed the blockchain transaction and marked the payment verified.",
      });
    }
    return true;
  });
}
