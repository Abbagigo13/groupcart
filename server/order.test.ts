import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
  getCurrentCommunity: vi.fn(),
  ensurePilotCommunity: vi.fn(),
  getActiveOrder: vi.fn(),
  getOrderBundle: vi.fn(),
  getOrderById: vi.fn(),
  getOrderMember: vi.fn(),
  listOrderMembers: vi.fn(),
  createOrderRecord: vi.fn(),
  joinOrder: vi.fn(),
  submitOrderPayment: vi.fn(),
  setOrderStatus: vi.fn(),
  verifyOrderPayment: vi.fn(),
  addOrderEvent: vi.fn(),
  recordVerifiedPiPayment: vi.fn(),
  upsertPiUser: vi.fn(),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
}));

vi.mock("./db", () => mocks);

import { appRouter } from "./routers";

function makeUser(id: number, name = "Test User") {
  return {
    id,
    openId: `user-${id}`,
    name,
    email: null,
    loginMethod: "pi",
    role: "user" as const,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
}

function makeContext(userId: number | null): TrpcContext {
  return {
    user: userId == null ? null : makeUser(userId),
    req: { headers: {}, protocol: "https" } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function makeOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    communityId: 5,
    organizerUserId: 99,
    supplierName: "Kora Supply Co.",
    productName: "Braided USB-C cable",
    productDescription: "Durable cables",
    productImageUrl: null,
    unitLabel: "cable",
    status: "open",
    minimumQuantity: 50,
    targetQuantity: 100,
    committedQuantity: 72,
    orderDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    pickupLocation: "Yaba Community Workshop",
    pickupWindow: "Saturday · 10:00–12:00",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function makeBundle(organizerUserId = 99) {
  const order = makeOrder({ organizerUserId });
  return {
    order,
    tiers: [
      { id: 1, orderId: 1, minimumQuantity: 0, pricePerUnitPi: "2.80", label: "Starter" },
      { id: 2, orderId: 1, minimumQuantity: 50, pricePerUnitPi: "2.40", label: "Circle" },
    ],
    members: [
      { id: 11, orderId: 1, userId: 1, committedQuantity: 8, paymentStatus: "submitted", paymentReference: "ref-1", joinedAt: new Date(), updatedAt: new Date(), userName: "Member One" },
      { id: 12, orderId: 1, userId: 2, committedQuantity: 12, paymentStatus: "verified", paymentReference: "ref-2", joinedAt: new Date(), updatedAt: new Date(), userName: "Member Two" },
    ],
    events: [{ id: 1, orderId: 1, actorUserId: 1, type: "opened", message: "Pilot order opened.", metadataJson: null, createdAt: new Date() }],
    payments: [
      { id: 21, orderId: 1, orderMemberId: 11, amountPi: "19.20", provider: "pi", status: "submitted", transactionReference: "ref-1", piPaymentId: null, transactionId: null, network: null, submittedAt: new Date(), verifiedAt: null, notes: null, createdAt: new Date() },
      { id: 22, orderId: 1, orderMemberId: 12, amountPi: "28.80", provider: "pi", status: "verified", transactionReference: "ref-2", piPaymentId: null, transactionId: null, network: null, submittedAt: new Date(), verifiedAt: new Date(), notes: null, createdAt: new Date() },
    ],
  };
}

const createInput = {
  communityId: 5,
  supplierName: "Kora Supply Co.",
  productName: "Braided USB-C cable",
  productDescription: "Durable cables",
  unitLabel: "cable",
  minimumQuantity: 50,
  targetQuantity: 100,
  orderDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  pickupLocation: "Yaba Community Workshop",
  pickupWindow: "Saturday · 10:00–12:00",
  tiers: [{ minimumQuantity: 0, pricePerUnitPi: "2.80", label: "Starter" }],
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getDb.mockResolvedValue({});
  mocks.getOrderById.mockResolvedValue(makeOrder());
  mocks.getOrderBundle.mockResolvedValue(makeBundle());
  mocks.getCurrentCommunity.mockResolvedValue({ id: 5, organizerUserId: 1 });
});

describe("order.byId authorization", () => {
  it("shows the full ledger and payments to the organizer", async () => {
    const caller = appRouter.createCaller(makeContext(99));
    const result = await caller.order.byId({ id: 1 });
    expect(result.viewer.isOrganizer).toBe(true);
    expect(result.members).toHaveLength(2);
    expect(result.payments).toHaveLength(2);
  });

  it("limits a member to public order data plus their own membership and payments", async () => {
    const caller = appRouter.createCaller(makeContext(1));
    const result = await caller.order.byId({ id: 1 });
    expect(result.viewer.isOrganizer).toBe(false);
    expect(result.viewer.membership?.userId).toBe(1);
    expect(result.members).toHaveLength(1);
    expect(result.members[0].userId).toBe(1);
    expect(result.payments).toHaveLength(1);
    expect(result.payments[0].orderMemberId).toBe(11);
  });

  it("does not leak other members to a non-member viewer", async () => {
    const caller = appRouter.createCaller(makeContext(3));
    const result = await caller.order.byId({ id: 1 });
    expect(result.members).toHaveLength(0);
    expect(result.payments).toHaveLength(0);
    expect(result.viewer.membership).toBeNull();
  });

  it("throws NOT_FOUND for a missing order", async () => {
    mocks.getOrderBundle.mockResolvedValue(undefined);
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.byId({ id: 999 })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("order.listMembers", () => {
  it("rejects non-organizers", async () => {
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.listMembers({ orderId: 1 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(mocks.listOrderMembers).not.toHaveBeenCalled();
  });

  it("returns the ledger for the organizer", async () => {
    mocks.getOrderById.mockResolvedValue(makeOrder({ organizerUserId: 1 }));
    mocks.listOrderMembers.mockResolvedValue([{ id: 11, userName: "Member One", committedQuantity: 8, paymentStatus: "submitted" }]);
    const caller = appRouter.createCaller(makeContext(1));
    const result = await caller.order.listMembers({ orderId: 1 });
    expect(result).toHaveLength(1);
    expect(mocks.listOrderMembers).toHaveBeenCalledWith(1);
  });
});

describe("order.create", () => {
  it("rejects minimum quantity above target", async () => {
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.create({ ...createInput, minimumQuantity: 120 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(mocks.createOrderRecord).not.toHaveBeenCalled();
  });

  it("rejects a deadline in the past", async () => {
    const caller = appRouter.createCaller(makeContext(1));
    await expect(
      caller.order.create({ ...createInput, orderDeadline: new Date(Date.now() - 60_000) })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects creating for a community the user does not organize", async () => {
    mocks.getCurrentCommunity.mockResolvedValue({ id: 7, organizerUserId: 2 });
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.create(createInput)).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(mocks.createOrderRecord).not.toHaveBeenCalled();
  });

  it("creates a draft order for the organizer", async () => {
    mocks.createOrderRecord.mockResolvedValue(42);
    const caller = appRouter.createCaller(makeContext(1));
    const result = await caller.order.create(createInput);
    expect(result).toEqual({ id: 42 });
    expect(mocks.createOrderRecord).toHaveBeenCalledWith(expect.objectContaining({ organizerUserId: 1, communityId: 5 }));
  });
});

describe("order.join", () => {
  it("maps missing orders to NOT_FOUND", async () => {
    mocks.joinOrder.mockResolvedValue({ ok: false, reason: "not_found" });
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.join({ orderId: 1, committedQuantity: 4 })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects closed orders and expired deadlines", async () => {
    const caller = appRouter.createCaller(makeContext(1));
    mocks.joinOrder.mockResolvedValue({ ok: false, reason: "not_open" });
    await expect(caller.order.join({ orderId: 1, committedQuantity: 4 })).rejects.toMatchObject({ code: "CONFLICT" });
    mocks.joinOrder.mockResolvedValue({ ok: false, reason: "deadline_passed" });
    await expect(caller.order.join({ orderId: 1, committedQuantity: 4 })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("returns the committed quantity and passes the member name", async () => {
    mocks.joinOrder.mockResolvedValue({ ok: true, committedQuantity: 4 });
    const caller = appRouter.createCaller(makeContext(1));
    const result = await caller.order.join({ orderId: 1, committedQuantity: 4 });
    expect(result).toEqual({ success: true, committedQuantity: 4 });
    expect(mocks.joinOrder).toHaveBeenCalledWith(expect.objectContaining({ orderId: 1, userId: 1, userName: "Test User", committedQuantity: 4 }));
  });
});

describe("order.submitPayment", () => {
  it("rejects non-members and closed payment windows", async () => {
    const caller = appRouter.createCaller(makeContext(1));
    mocks.submitOrderPayment.mockResolvedValue({ ok: false, reason: "not_member" });
    await expect(
      caller.order.submitPayment({ orderId: 1, amountPi: "19.20", transactionReference: "ref-123" })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    mocks.submitOrderPayment.mockResolvedValue({ ok: false, reason: "not_accepting_payments" });
    await expect(
      caller.order.submitPayment({ orderId: 1, amountPi: "19.20", transactionReference: "ref-123" })
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("records a submitted reference and preserves an existing verified status", async () => {
    const caller = appRouter.createCaller(makeContext(1));
    mocks.submitOrderPayment.mockResolvedValue({ ok: true, status: "submitted" });
    await expect(
      caller.order.submitPayment({ orderId: 1, amountPi: "19.20", transactionReference: "ref-123" })
    ).resolves.toEqual({ success: true, status: "submitted" });
    mocks.submitOrderPayment.mockResolvedValue({ ok: true, status: "verified" });
    await expect(
      caller.order.submitPayment({ orderId: 1, amountPi: "19.20", transactionReference: "ref-456" })
    ).resolves.toEqual({ success: true, status: "verified" });
  });
});

describe("order.verifyPayment", () => {
  it("rejects non-organizers", async () => {
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.verifyPayment({ orderId: 1, memberId: 11 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(mocks.verifyOrderPayment).not.toHaveBeenCalled();
  });

  it("maps missing payment records to CONFLICT", async () => {
    mocks.getOrderById.mockResolvedValue(makeOrder({ organizerUserId: 1 }));
    mocks.verifyOrderPayment.mockResolvedValue({ ok: false, reason: "payment_not_found" });
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.verifyPayment({ orderId: 1, memberId: 11 })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("verifies a member payment for the organizer", async () => {
    mocks.getOrderById.mockResolvedValue(makeOrder({ organizerUserId: 1 }));
    mocks.verifyOrderPayment.mockResolvedValue({ ok: true });
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.verifyPayment({ orderId: 1, memberId: 11 })).resolves.toEqual({ success: true });
    expect(mocks.verifyOrderPayment).toHaveBeenCalledWith({ orderId: 1, memberId: 11, actorUserId: 1 });
  });
});

describe("order.updateStatus", () => {
  it("rejects non-organizers", async () => {
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.updateStatus({ orderId: 1, status: "closed" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects illegal transitions", async () => {
    mocks.getOrderById.mockResolvedValue(makeOrder({ organizerUserId: 1, status: "closed" }));
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.updateStatus({ orderId: 1, status: "open" })).rejects.toMatchObject({ code: "CONFLICT" });
    expect(mocks.setOrderStatus).not.toHaveBeenCalled();
  });

  it("applies a legal transition for the organizer", async () => {
    mocks.getOrderById.mockResolvedValue(makeOrder({ organizerUserId: 1, status: "open" }));
    const caller = appRouter.createCaller(makeContext(1));
    const result = await caller.order.updateStatus({ orderId: 1, status: "payment_window" });
    expect(result).toEqual({ success: true, status: "payment_window" });
    expect(mocks.setOrderStatus).toHaveBeenCalledWith(1, 1, "payment_window");
  });
});

describe("order.active", () => {
  it("returns the active bundle with viewer metadata", async () => {
    mocks.ensurePilotCommunity.mockResolvedValue({ id: 5, organizerUserId: 1 });
    mocks.getActiveOrder.mockResolvedValue(makeOrder({ organizerUserId: 1 }));
    mocks.getOrderBundle.mockResolvedValue(makeBundle(1));
    const caller = appRouter.createCaller(makeContext(1));
    const result = await caller.order.active();
    expect(result?.viewer.isOrganizer).toBe(true);
    expect(result?.order.id).toBe(1);
  });

  it("returns null when the community has no active order", async () => {
    mocks.ensurePilotCommunity.mockResolvedValue({ id: 5, organizerUserId: 1 });
    mocks.getActiveOrder.mockResolvedValue(undefined);
    const caller = appRouter.createCaller(makeContext(1));
    await expect(caller.order.active()).resolves.toBeNull();
  });
});
