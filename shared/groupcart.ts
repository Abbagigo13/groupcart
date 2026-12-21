export type OrderStatus =
  | "draft"
  | "open"
  | "threshold_met"
  | "payment_window"
  | "finalized"
  | "ready_for_pickup"
  | "closed";

export type PaymentStatus = "not_started" | "pending" | "submitted" | "verified" | "needs_review";

export type TierLike = {
  minimumQuantity: number;
  pricePerUnitPi: string | number;
  label?: string;
};

export const ORDER_STATUSES: OrderStatus[] = [
  "draft",
  "open",
  "threshold_met",
  "payment_window",
  "finalized",
  "ready_for_pickup",
  "closed",
];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  "not_started",
  "pending",
  "submitted",
  "verified",
  "needs_review",
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  draft: "Draft",
  open: "Open for joining",
  threshold_met: "Threshold met",
  payment_window: "Payment window",
  finalized: "Finalized",
  ready_for_pickup: "Ready for pickup",
  closed: "Closed",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  not_started: "Not started",
  pending: "Pending",
  submitted: "Submitted",
  verified: "Verified",
  needs_review: "Needs review",
};

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  draft: ["open"],
  open: ["threshold_met", "payment_window", "closed"],
  threshold_met: ["payment_window", "open", "closed"],
  payment_window: ["finalized", "open", "closed"],
  finalized: ["ready_for_pickup", "closed"],
  ready_for_pickup: ["closed"],
  closed: [],
};

const JOINABLE_STATUSES: OrderStatus[] = ["open"];
const PAYABLE_STATUSES: OrderStatus[] = ["open", "threshold_met", "payment_window"];

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as string[]).includes(value);
}

export function isPaymentStatus(value: string): value is PaymentStatus {
  return (PAYMENT_STATUSES as string[]).includes(value);
}

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function isOrderJoinable(status: OrderStatus): boolean {
  return JOINABLE_STATUSES.includes(status);
}

export function orderAcceptsPayments(status: OrderStatus): boolean {
  return PAYABLE_STATUSES.includes(status);
}

export function sortTiers<T extends TierLike>(tiers: T[]): T[] {
  return [...tiers].sort((a, b) => a.minimumQuantity - b.minimumQuantity);
}

export function selectActiveTier<T extends TierLike>(tiers: T[], committed: number): T | undefined {
  const sorted = sortTiers(tiers);
  if (sorted.length === 0) return undefined;
  let active = sorted[0];
  for (const tier of sorted) {
    if (tier.minimumQuantity <= committed) active = tier;
  }
  return active;
}

export function selectNextTier<T extends TierLike>(tiers: T[], committed: number): T | undefined {
  return sortTiers(tiers).find(tier => tier.minimumQuantity > committed);
}

export function tierPrice(tier: TierLike | undefined): number {
  if (!tier) return 0;
  const value = Number(tier.pricePerUnitPi);
  return Number.isFinite(value) ? value : 0;
}

export function thresholdProgress(committed: number, target: number): number {
  if (target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((committed / target) * 100)));
}

export function formatPi(value: number | string, decimals = 2): string {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount)) return "0.00";
  return amount.toFixed(decimals);
}

export function formatShortDate(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatEventDate(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return `Today · ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  }
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function initialsFor(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
