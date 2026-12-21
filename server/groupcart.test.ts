import { describe, expect, it } from "vitest";
import {
  canTransitionOrderStatus,
  formatPi,
  initialsFor,
  isOrderJoinable,
  orderAcceptsPayments,
  selectActiveTier,
  selectNextTier,
  thresholdProgress,
  tierPrice,
  type TierLike,
} from "../shared/groupcart";

const tiers: TierLike[] = [
  { minimumQuantity: 80, pricePerUnitPi: "2.10", label: "Best price" },
  { minimumQuantity: 0, pricePerUnitPi: "2.80", label: "Starter" },
  { minimumQuantity: 50, pricePerUnitPi: "2.40", label: "Circle" },
];

describe("threshold pricing helpers", () => {
  it("selects the highest reached tier even when tiers are unsorted", () => {
    expect(selectActiveTier(tiers, 0)?.label).toBe("Starter");
    expect(selectActiveTier(tiers, 49)?.label).toBe("Starter");
    expect(selectActiveTier(tiers, 50)?.label).toBe("Circle");
    expect(selectActiveTier(tiers, 79)?.label).toBe("Circle");
    expect(selectActiveTier(tiers, 80)?.label).toBe("Best price");
    expect(selectActiveTier(tiers, 250)?.label).toBe("Best price");
  });

  it("returns the next locked tier above the committed quantity", () => {
    expect(selectNextTier(tiers, 0)?.label).toBe("Circle");
    expect(selectNextTier(tiers, 49)?.label).toBe("Circle");
    expect(selectNextTier(tiers, 50)?.label).toBe("Best price");
    expect(selectNextTier(tiers, 80)).toBeUndefined();
  });

  it("handles empty tiers and invalid prices safely", () => {
    expect(selectActiveTier([], 10)).toBeUndefined();
    expect(selectNextTier([], 10)).toBeUndefined();
    expect(tierPrice(undefined)).toBe(0);
    expect(tierPrice({ minimumQuantity: 0, pricePerUnitPi: "not-a-number" })).toBe(0);
    expect(formatPi("2.4")).toBe("2.40");
    expect(formatPi(Number.NaN)).toBe("0.00");
  });

  it("clamps progress between 0 and 100", () => {
    expect(thresholdProgress(0, 100)).toBe(0);
    expect(thresholdProgress(72, 100)).toBe(72);
    expect(thresholdProgress(150, 100)).toBe(100);
    expect(thresholdProgress(10, 0)).toBe(0);
  });
});

describe("order lifecycle helpers", () => {
  it("allows only legal lifecycle transitions", () => {
    expect(canTransitionOrderStatus("draft", "open")).toBe(true);
    expect(canTransitionOrderStatus("open", "payment_window")).toBe(true);
    expect(canTransitionOrderStatus("threshold_met", "open")).toBe(true);
    expect(canTransitionOrderStatus("finalized", "ready_for_pickup")).toBe(true);
    expect(canTransitionOrderStatus("closed", "open")).toBe(false);
    expect(canTransitionOrderStatus("draft", "closed")).toBe(false);
    expect(canTransitionOrderStatus("ready_for_pickup", "open")).toBe(false);
  });

  it("keeps join and payment availability explicit", () => {
    expect(isOrderJoinable("open")).toBe(true);
    expect(isOrderJoinable("draft")).toBe(false);
    expect(isOrderJoinable("closed")).toBe(false);
    expect(orderAcceptsPayments("open")).toBe(true);
    expect(orderAcceptsPayments("threshold_met")).toBe(true);
    expect(orderAcceptsPayments("payment_window")).toBe(true);
    expect(orderAcceptsPayments("closed")).toBe(false);
    expect(orderAcceptsPayments("finalized")).toBe(false);
  });

  it("builds readable initials for participant avatars", () => {
    expect(initialsFor("Ada M.")).toBe("AM");
    expect(initialsFor("Kelechi")).toBe("KE");
    expect(initialsFor("")).toBe("GC");
    expect(initialsFor(null)).toBe("GC");
  });
});
