import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Copy,
  CreditCard,
  FileText,
  LogIn,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { Link } from "wouter";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  formatPi,
  thresholdProgress,
  type OrderStatus,
  type PaymentStatus,
  type TierLike,
} from "@shared/groupcart";
import { authenticateWithPi } from "@/lib/pi";
import { trpc } from "@/lib/trpc";

export type { OrderStatus, PaymentStatus };

const now = Date.now();
const demoDeadlineDate = new Date(now + 14 * 24 * 60 * 60 * 1000);
const demoPickupDate = new Date(now + 18 * 24 * 60 * 60 * 1000);

export const demoOrder = {
  id: "cables-apr-26",
  community: "Lagos Makers Circle",
  supplier: "Kora Supply Co.",
  product: "Braided USB-C cable",
  description: "Durable 2m cables for the community's shared workshop kits.",
  unit: "cable",
  committed: 72,
  target: 100,
  minimum: 50,
  deadline: demoDeadlineDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
  pickup: `${demoPickupDate.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })} · 10:00–12:00`,
  location: "Yaba Community Workshop",
  currentPrice: 2.4,
  nextPrice: 2.1,
  nextThreshold: 80,
  tiers: [
    { label: "Starter", min: 0, price: 2.8 },
    { label: "Circle", min: 50, price: 2.4 },
    { label: "Best price", min: 80, price: 2.1 },
  ],
};

export const demoTiers: TierLike[] = [
  { minimumQuantity: 0, pricePerUnitPi: "2.80", label: "Starter" },
  { minimumQuantity: 50, pricePerUnitPi: "2.40", label: "Circle" },
  { minimumQuantity: 80, pricePerUnitPi: "2.10", label: "Best price" },
];

export const demoMembers = [
  { initials: "AM", name: "Ada M.", qty: 24, status: "verified" as PaymentStatus, color: "bg-[#DDF6EA]" },
  { initials: "KO", name: "Kelechi O.", qty: 28, status: "submitted" as PaymentStatus, color: "bg-[#F0ECFF]" },
  { initials: "SA", name: "Sam A.", qty: 20, status: "verified" as PaymentStatus, color: "bg-[#FDE3D9]" },
];

const avatarPalette = ["bg-[#DDF6EA]", "bg-[#F0ECFF]", "bg-[#FDE3D9]", "bg-[#E9E4FB]"];

export function avatarColor(index: number) {
  return avatarPalette[index % avatarPalette.length];
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      {!compact && <span className="text-[17px] font-black tracking-[-0.05em] text-[#242238]">GroupCart</span>}
    </div>
  );
}

type StatusValue = PaymentStatus | OrderStatus | "ready";

export function StatusPill({ status }: { status: StatusValue }) {
  const paymentLabels = PAYMENT_STATUS_LABELS as Record<string, string>;
  const orderLabels = ORDER_STATUS_LABELS as Record<string, string>;
  const labels: Record<string, string> = { ...orderLabels, ...paymentLabels, ready: "Ready for pickup" };
  const label = labels[status] ?? status.replaceAll("_", " ");
  const success = status === "verified" || status === "ready" || status === "ready_for_pickup" || status === "finalized";
  const icon = success ? (
    <Check size={13} />
  ) : status === "submitted" || status === "pending" ? (
    <Clock3 size={13} />
  ) : status === "needs_review" ? (
    <ShieldCheck size={13} />
  ) : null;
  return (
    <span className={`status-pill status-${status}`}>
      {icon}
      {label}
    </span>
  );
}

export function ThresholdRibbon({
  committed = demoOrder.committed,
  target = demoOrder.target,
  minimum = demoOrder.minimum,
  nextThreshold = demoOrder.nextThreshold,
  nextPrice = demoOrder.nextPrice,
  unit = demoOrder.unit,
  compact = false,
}: {
  committed?: number;
  target?: number;
  minimum?: number;
  nextThreshold?: number | null;
  nextPrice?: number | null;
  unit?: string;
  compact?: boolean;
}) {
  const percentage = thresholdProgress(committed, target);
  const minStop = target > 0 ? Math.max(0, Math.min(100, (minimum / target) * 100)) : 0;
  const nextStop = nextThreshold != null && target > 0 ? Math.max(0, Math.min(100, (nextThreshold / target) * 100)) : null;
  const remaining = nextThreshold != null ? Math.max(0, nextThreshold - committed) : 0;
  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Community progress</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="metric-number">{committed}</span>
            <span className="text-sm text-[#77738C]">
              / {target} {unit}s
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs font-semibold text-[#77738C]">{nextPrice == null ? "Best price" : "Next price"}</div>
          <div className="text-lg font-extrabold text-[#5F4BC2]">
            {nextPrice == null ? "Unlocked" : `π ${formatPi(nextPrice)}`}
          </div>
        </div>
      </div>
      <div
        className="threshold-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
        aria-label={`${percentage}% of target quantity committed`}
      >
        <motion.div
          className="threshold-fill"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        />
        <span className="threshold-stop stop-min" style={{ left: `${minStop}%` }} />
        {nextStop != null && <span className="threshold-stop stop-next" style={{ left: `${nextStop}%` }} />}
      </div>
      <div className="flex justify-between gap-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A96A7]">
        <span>Min {minimum}</span>
        <span>
          {nextThreshold == null || nextPrice == null
            ? "Best price unlocked"
            : `${remaining} more to unlock π ${formatPi(nextPrice)}`}
        </span>
      </div>
    </div>
  );
}

export function OrderMeta({
  compact = false,
  supplier = demoOrder.supplier,
  deadline = demoOrder.deadline,
  location = demoOrder.location,
}: {
  compact?: boolean;
  supplier?: string;
  deadline?: string;
  location?: string;
}) {
  const items = [
    { icon: <Package size={15} />, label: "Supplier", value: supplier },
    { icon: <Clock3 size={15} />, label: "Deadline", value: deadline },
    { icon: <MapPin size={15} />, label: "Pickup", value: location },
  ];
  return (
    <div className={`grid gap-2 ${compact ? "grid-cols-1" : "sm:grid-cols-3"}`}>
      {items.map(item => (
        <div className="receipt-tab" key={item.label}>
          <div className="receipt-icon">{item.icon}</div>
          <div>
            <div className="eyebrow">{item.label}</div>
            <div className="mt-0.5 text-sm font-bold text-[#242238]">{item.value}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function MemberStack({
  members = demoMembers,
  count,
}: {
  members?: { initials: string; name: string; color?: string }[];
  count?: number;
}) {
  const shown = members.slice(0, 4);
  const total = count ?? members.length;
  return (
    <div className="flex items-center">
      <div className="avatar-stack">
        {shown.map((member, index) => (
          <div
            key={`${member.initials}-${index}`}
            className={`member-avatar ${member.color ?? avatarColor(index)}`}
            title={member.name}
          >
            {member.initials}
          </div>
        ))}
        {shown.length === 0 && <div className="member-avatar bg-[#F0ECFF]">GC</div>}
      </div>
      <span className="ml-3 text-sm font-semibold text-[#77738C]">
        {total === 0 ? "No members yet" : `${total} ${total === 1 ? "member" : "members"} are in`}
      </span>
    </div>
  );
}

export function OrderHeroCard({ onOpen }: { onOpen?: () => void }) {
  return (
    <motion.div
      className="clay-card clay-card-lavender overflow-hidden"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="flex flex-col gap-8 p-5 sm:p-7 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-xl">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="soft-badge">
              <Sparkles size={13} /> Active order
            </span>
            <span className="text-xs font-semibold text-[#77738C]">{demoOrder.community}</span>
          </div>
          <h2 className="display-sm">{demoOrder.product}</h2>
          <p className="mt-3 max-w-md text-[15px] leading-7 text-[#5D596F]">
            {demoOrder.description} Buy together, hit the next threshold, and keep every payment and pickup detail in one
            place.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <div>
              <div className="eyebrow">Current price</div>
              <div className="mt-1 text-2xl font-black tracking-[-0.04em] text-[#5F4BC2]">
                π {formatPi(demoOrder.currentPrice)}{" "}
                <span className="text-sm font-semibold text-[#77738C]">/ {demoOrder.unit}</span>
              </div>
            </div>
            <div className="h-9 w-px bg-[#DAD4F2]" />
            <MemberStack count={23} />
          </div>
        </div>
        <div className="w-full max-w-sm rounded-[22px] bg-white/75 p-4 shadow-[0_12px_28px_rgba(95,75,194,0.08)] sm:p-5">
          <ThresholdRibbon />
          <button onClick={onOpen} className="primary-button mt-6 w-full">
            View order <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  body,
  action,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <div className="eyebrow text-[#8B78E6]">{eyebrow}</div>
        <h2 className="display-md mt-2 max-w-2xl">{title}</h2>
        {body && <p className="mt-3 max-w-xl text-[15px] leading-7 text-[#77738C]">{body}</p>}
      </div>
      {action}
    </div>
  );
}

export function FeatureCard({
  icon,
  title,
  body,
  tint,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  tint: "lavender" | "mint" | "coral";
}) {
  return (
    <div className={`feature-card feature-${tint}`}>
      <div className="feature-icon">{icon}</div>
      <h3 className="mt-5 text-lg font-black tracking-[-0.03em] text-[#242238]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-[#77738C]">{body}</p>
    </div>
  );
}

export function CopyCode({ children }: { children: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(children);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };
  return (
    <div className="code-row">
      <code>{children}</code>
      <button aria-label={`Copy ${children}`} className="icon-button" onClick={() => void copy()}>
        <Copy size={15} />
      </button>
    </div>
  );
}

export function PiSignInButton({ compact = false }: { compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  const meQuery = trpc.auth.me.useQuery(undefined, { retry: false, staleTime: 60_000 });
  const user = meQuery.data;
  if (user) {
    return (
      <span className="soft-badge signed-in-badge">
        <Check size={13} /> Signed in{user.name ? ` · ${user.name}` : ""}
      </span>
    );
  }
  const signIn = async () => {
    setBusy(true);
    try {
      const auth = await authenticateWithPi();
      toast.success(`Signed in as @${auth.user.username}`);
      window.location.reload();
    } catch (error) {
      toast.error("Pi sign-in was not completed", {
        description: error instanceof Error ? error.message : "Try again inside Pi Browser.",
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <button className={`primary-button ${compact ? "compact-button" : "w-full"}`} onClick={() => void signIn()} disabled={busy}>
      <LogIn size={15} /> {busy ? "Connecting…" : "Sign in with Pi"}
    </button>
  );
}

const appNavLinks = [
  { label: "Overview", href: "/app", icon: <Sparkles size={17} /> },
  { label: "Create order", href: "/app/create", icon: <Package size={17} /> },
  { label: "Docs", href: "/overview", icon: <FileText size={17} /> },
  { label: "Settings", href: "/app/settings", icon: <ShieldCheck size={17} /> },
];

export function AppNav({ active = "Overview" }: { active?: string }) {
  return (
    <>
      <aside className="hidden lg:flex lg:w-[224px] lg:flex-col lg:border-r lg:border-[#E7E3F2] lg:bg-white/65 lg:px-5 lg:py-6">
        <Link href="/" aria-label="GroupCart home">
          <BrandMark />
        </Link>
        <div className="mt-8">
          <PiSignInButton />
        </div>
        <div className="mt-8 space-y-1">
          {appNavLinks.map(link => (
            <Link
              href={link.href}
              className={`nav-link ${active === link.label ? "nav-link-active" : ""}`}
              key={link.label}
            >
              {link.icon}
              {link.label}
            </Link>
          ))}
        </div>
        <div className="mt-auto clay-card clay-card-mint p-4">
          <div className="text-xs font-black uppercase tracking-[0.12em] text-[#4E765B]">Pilot community</div>
          <div className="mt-2 text-sm font-bold text-[#242238]">Lagos Makers Circle</div>
          <div className="mt-1 text-xs leading-5 text-[#77738C]">One trusted group. One clear order.</div>
        </div>
      </aside>
      <header className="flex items-center justify-between border-b border-[#E7E3F2] bg-white/75 px-4 py-4 lg:hidden">
        <Link href="/" aria-label="GroupCart home">
          <BrandMark />
        </Link>
        <PiSignInButton compact />
      </header>
    </>
  );
}

const mobileTabs = [
  { label: "Home", href: "/", icon: <Sparkles size={17} /> },
  { label: "Orders", href: "/app", icon: <Package size={17} /> },
  { label: "Docs", href: "/overview", icon: <FileText size={17} /> },
  { label: "Settings", href: "/app/settings", icon: <ShieldCheck size={17} /> },
];

export function MobileTabs({ active = "Orders" }: { active?: string }) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 flex items-center justify-around border-t border-[#E7E3F2] bg-white/90 px-2 py-3 backdrop-blur lg:hidden">
      {mobileTabs.map(item => (
        <Link
          className={`mobile-tab ${active === item.label ? "mobile-tab-active" : ""}`}
          href={item.href}
          key={item.label}
        >
          {item.icon}
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export type TimelineEvent = {
  id?: number | string;
  date: string;
  title: string;
  body?: string;
};

const demoEvents: TimelineEvent[] = [
  {
    date: "Today",
    title: "Kelechi joined with 12 cables",
    body: "The circle is 8 units away from the best price.",
  },
  {
    date: "Yesterday",
    title: "Order opened by Ada M.",
    body: "Pickup terms are set for Yaba Community Workshop.",
  },
  {
    date: "Last week",
    title: "Supplier quote confirmed",
    body: "Kora Supply Co. confirmed stock for 100 cables.",
  },
];

export function Timeline({ events = demoEvents }: { events?: TimelineEvent[] }) {
  if (events.length === 0) {
    return <p className="text-sm leading-6 text-[#77738C]">No activity has been recorded for this order yet.</p>;
  }
  return (
    <div className="space-y-5">
      {events.map((event, index) => (
        <div className="flex gap-3" key={event.id ?? `${event.date}-${event.title}`}>
          <div className="flex w-10 flex-col items-center">
            <div className={`timeline-dot ${index === 0 ? "timeline-dot-active" : ""}`} />
            {index < events.length - 1 && <div className="timeline-line" />}
          </div>
          <div className="pb-2">
            <div className="eyebrow">{event.date}</div>
            <div className="mt-1 text-sm font-extrabold text-[#242238]">{event.title}</div>
            {event.body && <div className="mt-1 text-sm leading-6 text-[#77738C]">{event.body}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PaymentCard({
  status = "submitted",
  amountPi,
  transactionReference,
  onAmountChange,
  onReferenceChange,
  onAction,
  onPiPay,
  submitting,
  piBusy,
}: {
  status?: PaymentStatus;
  amountPi?: string;
  transactionReference?: string;
  onAmountChange?: (value: string) => void;
  onReferenceChange?: (value: string) => void;
  onAction?: () => void;
  onPiPay?: () => void;
  submitting?: boolean;
  piBusy?: boolean;
}) {
  return (
    <div className="clay-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="eyebrow">Your payment</div>
          <div className="mt-1 text-xl font-black tracking-[-0.04em] text-[#242238]">
            π {amountPi ?? formatPi(demoOrder.currentPrice * 8)}
          </div>
        </div>
        <div className="rounded-2xl bg-[#F0ECFF] p-3 text-[#5F4BC2]">
          <CreditCard size={20} />
        </div>
      </div>
      <div className="mt-4">
        <StatusPill status={status} />
      </div>
      <p className="mt-3 text-sm leading-6 text-[#77738C]">
        Pi verifies the blockchain transaction. GroupCart marks a payment verified only after the server confirms Pi
        completion or the organizer reviews the record.
      </p>
      {status === "not_started" && (
        <div className="mt-4 space-y-3">
          {onPiPay && (
            <button onClick={onPiPay} className="primary-button w-full" disabled={piBusy}>
              {piBusy ? "Opening Pi payment…" : "Pay with Pi"} <ArrowRight size={16} />
            </button>
          )}
          <div className="eyebrow text-center">or submit a reference for organizer review</div>
          <label className="field-label">
            Amount in Pi
            <input
              className="field-input"
              inputMode="decimal"
              value={amountPi ?? ""}
              onChange={event => onAmountChange?.(event.target.value)}
              placeholder="19.20"
            />
          </label>
          <label className="field-label">
            Pi transaction reference
            <input
              className="field-input"
              value={transactionReference ?? ""}
              onChange={event => onReferenceChange?.(event.target.value)}
              placeholder="Paste the reference from Pi"
            />
          </label>
          <button onClick={onAction} className="outline-button mt-1 w-full" disabled={submitting}>
            {submitting ? "Submitting…" : "Submit payment reference"} <ArrowRight size={16} />
          </button>
          <div className="flex gap-2 rounded-2xl bg-[#F0ECFF] p-3 text-xs leading-5 text-[#77738C]">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#5F4BC2]" />
            <span>Only submit a transaction reference. GroupCart never asks for a wallet passphrase or private key.</span>
          </div>
        </div>
      )}
      {status === "submitted" && (
        <p className="mt-4 rounded-2xl bg-[#FFF0D9] p-3 text-xs leading-5 text-[#8A5B22]">
          Payment reference recorded — waiting for Pi verification or organizer review. This is not verified yet.
        </p>
      )}
      {status === "pending" && (
        <p className="mt-4 rounded-2xl bg-[#F0ECFF] p-3 text-xs leading-5 text-[#5F4BC2]">
          Pi payment approved and waiting for blockchain completion.
        </p>
      )}
      {status === "verified" && (
        <p className="mt-4 rounded-2xl bg-[#DDF6EA] p-3 text-xs leading-5 text-[#2D8A67]">
          Payment verified. Keep this record for your pickup.
        </p>
      )}
      {status === "needs_review" && (
        <p className="mt-4 rounded-2xl bg-[#FDE3D9] p-3 text-xs leading-5 text-[#A95B43]">
          The organizer needs to review this payment reference before it can be verified.
        </p>
      )}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Package size={22} />
      </div>
      <h3 className="mt-4 text-lg font-black text-[#242238]">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-[#77738C]">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="faq-item">
      <summary>
        {question}
        <ChevronRight size={17} />
      </summary>
      <p>{answer}</p>
    </details>
  );
}

export function DemoBanner({
  message = "Demo preview — sign in with Pi to load and save your community order.",
}: {
  message?: string;
}) {
  return (
    <div className="demo-banner" role="status">
      <div className="flex items-center gap-2">
        <Sparkles size={15} />
        <span>{message}</span>
      </div>
      <PiSignInButton compact />
    </div>
  );
}

export function SkeletonLine({ width = "100%" }: { width?: string }) {
  return <div className="skeleton-line" style={{ width }} />;
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="clay-card space-y-3 p-5 sm:p-7" aria-hidden="true">
      <SkeletonLine width="34%" />
      <SkeletonLine width="72%" />
      {Array.from({ length: Math.max(0, lines - 2) }).map((_, index) => (
        <SkeletonLine key={index} width={index % 2 === 0 ? "100%" : "84%"} />
      ))}
    </div>
  );
}

export function ErrorPanel({
  title = "Something went wrong",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="error-panel" role="alert">
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#B9565E]" />
        <div>
          <div className="text-sm font-black text-[#242238]">{title}</div>
          <p className="mt-1 text-sm leading-6 text-[#77738C]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button className="outline-button mt-4" onClick={onRetry}>
          <RefreshCw size={15} /> Try again
        </button>
      )}
    </div>
  );
}

export type LedgerMember = {
  id: number;
  userName: string;
  committedQuantity: number;
  paymentStatus: PaymentStatus;
  paymentReference?: string | null;
};

export function LedgerTable({
  members,
  unit,
  canVerify = false,
  onVerify,
  verifyingId,
}: {
  members: LedgerMember[];
  unit: string;
  canVerify?: boolean;
  onVerify?: (memberId: number) => void;
  verifyingId?: number | null;
}) {
  if (members.length === 0) {
    return <p className="text-sm leading-6 text-[#77738C]">No participants have joined this order yet.</p>;
  }
  return (
    <div className="ledger-wrap">
      <table className="ledger-table">
        <thead>
          <tr>
            <th>Member</th>
            <th>Quantity</th>
            <th>Payment</th>
            <th>Reference</th>
            {canVerify && <th>Review</th>}
          </tr>
        </thead>
        <tbody>
          {members.map(member => (
            <tr key={member.id}>
              <td className="font-bold text-[#242238]">{member.userName}</td>
              <td>
                {member.committedQuantity} {unit}s
              </td>
              <td>
                <StatusPill status={member.paymentStatus} />
              </td>
              <td className="ledger-reference">{member.paymentReference ?? "—"}</td>
              {canVerify && (
                <td>
                  {member.paymentStatus === "verified" ? (
                    <span className="text-xs font-bold text-[#2D8A67]">Verified</span>
                  ) : member.paymentStatus === "not_started" ? (
                    <span className="text-xs font-bold text-[#9A96A7]">Awaiting payment</span>
                  ) : (
                    <button
                      className="outline-button compact-button"
                      onClick={() => onVerify?.(member.id)}
                      disabled={verifyingId === member.id}
                    >
                      {verifyingId === member.id ? "Saving…" : "Verify"}
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PublicNav() {
  return (
    <header className="public-nav">
      <Link href="/" aria-label="GroupCart home">
        <BrandMark />
      </Link>
      <nav className="hidden items-center gap-7 md:flex">
        <Link href="/overview">Overview</Link>
        <a href="/#how-it-works">How it works</a>
        <a href="/#features">Features</a>
        <a href="/#architecture">Architecture</a>
        <a href="/#faq">FAQ</a>
      </nav>
      <Link href="/app" className="outline-button">
        Open demo <ArrowRight size={15} />
      </Link>
    </header>
  );
}

export function TrustNote() {
  return (
    <div className="trust-note">
      <ShieldCheck size={16} />
      <span>Non-custodial: GroupCart never asks for a passphrase, holds Pi, or guarantees refunds.</span>
    </div>
  );
}

export function MemberDots({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#77738C]">
      <Users size={14} /> {count} joined
    </span>
  );
}
