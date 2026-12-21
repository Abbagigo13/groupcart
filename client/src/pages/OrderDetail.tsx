import { ArrowLeft, ArrowRight, CalendarDays, Copy, MapPin, Minus, Plus, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useRoute } from "wouter";
import { toast } from "sonner";
import {
  AppNav,
  DemoBanner,
  ErrorPanel,
  LedgerTable,
  MobileTabs,
  PaymentCard,
  SkeletonCard,
  StatusPill,
  ThresholdRibbon,
  Timeline,
  demoMembers,
  demoOrder,
  demoTiers,
  type LedgerMember,
  type OrderStatus,
  type PaymentStatus,
  type TimelineEvent,
} from "@/components/groupcart";
import { trpc } from "@/lib/trpc";
import { authenticateWithPi, createPiPayment, getPiAccessToken } from "@/lib/pi";
import {
  ORDER_STATUS_LABELS,
  ORDER_TRANSITIONS,
  formatEventDate,
  formatPi,
  formatShortDate,
  selectActiveTier,
  selectNextTier,
  sortTiers,
  tierPrice,
} from "@shared/groupcart";

function eventTitle(type: string) {
  switch (type) {
    case "opened":
      return "Order opened";
    case "created":
      return "Draft order created";
    case "member_joined":
      return "Member commitment";
    case "payment_submitted":
      return "Payment submitted";
    case "payment_verified":
      return "Payment verified";
    case "status_changed":
      return "Order status updated";
    default:
      return type.replaceAll("_", " ");
  }
}

export default function OrderDetail() {
  const [, navigate] = useLocation();
  const [, params] = useRoute("/app/order/:id");
  const numericId = Number(params?.id);
  const hasNumericId = Number.isInteger(numericId) && numericId > 0;
  const utils = trpc.useUtils();

  const byIdQuery = trpc.order.byId.useQuery(
    { id: hasNumericId ? numericId : 1 },
    { enabled: hasNumericId, retry: false, staleTime: 10_000 }
  );
  const activeQuery = trpc.order.active.useQuery(undefined, {
    enabled: !hasNumericId,
    retry: false,
    staleTime: 10_000,
  });
  const query = hasNumericId ? byIdQuery : activeQuery;
  const bundle = query.data ?? null;
  const order = bundle?.order;
  const persisted = Boolean(bundle && order);
  const errorCode = query.error?.data?.code;
  const loading = query.isLoading;
  const demoFallback =
    !loading &&
    !persisted &&
    (errorCode === "UNAUTHORIZED" ||
      errorCode === "PRECONDITION_FAILED" ||
      (!hasNumericId && query.isSuccess && !activeQuery.data));
  const hardError = query.isError && !demoFallback;
  const isOrganizer = bundle?.viewer.isOrganizer ?? false;
  const membership = bundle?.viewer.membership ?? null;

  const tiers = bundle?.tiers ?? demoTiers;
  const unit = order?.unitLabel ?? demoOrder.unit;
  const target = order?.targetQuantity ?? demoOrder.target;
  const minimum = order?.minimumQuantity ?? demoOrder.minimum;
  const committedBase = order?.committedQuantity ?? demoOrder.committed;
  const status = order?.status ?? "open";
  const productName = order?.productName ?? demoOrder.product;
  const productDescription = order?.productDescription ?? demoOrder.description;
  const supplierName = order?.supplierName ?? demoOrder.supplier;
  const deadline = order ? formatShortDate(order.orderDeadline) : demoOrder.deadline;
  const pickupWindow = order?.pickupWindow ?? demoOrder.pickup;
  const pickupLocation = order?.pickupLocation ?? demoOrder.location;

  const [quantity, setQuantity] = useState(8);
  const [previewJoined, setPreviewJoined] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("not_started");
  const [amountPi, setAmountPi] = useState((demoOrder.currentPrice * 8).toFixed(2));
  const [transactionReference, setTransactionReference] = useState("");
  const [piBusy, setPiBusy] = useState(false);
  const [verifyingId, setVerifyingId] = useState<number | null>(null);
  const syncedMembershipRef = useRef<number | null>(null);
  const syncedPaymentRef = useRef<string | null>(null);

  useEffect(() => {
    if (membership && syncedMembershipRef.current !== membership.id) {
      syncedMembershipRef.current = membership.id;
      setQuantity(membership.committedQuantity);
    }
  }, [membership]);

  useEffect(() => {
    if (!membership) return;
    const key = `${membership.id}:${membership.paymentStatus}`;
    if (syncedPaymentRef.current !== key) {
      syncedPaymentRef.current = key;
      setPaymentStatus(membership.paymentStatus);
    }
  }, [membership]);

  const committed =
    committedBase + (!persisted && previewJoined ? Math.max(0, quantity - 8) : 0);
  const sortedTiers = sortTiers(tiers);
  const activeTier = selectActiveTier(tiers, committed);
  const nextTier = selectNextTier(tiers, committed);
  const currentPrice = tierPrice(activeTier) || demoOrder.currentPrice;
  const nextPrice = nextTier ? tierPrice(nextTier) : null;
  const nextThreshold = nextTier?.minimumQuantity ?? null;
  const percentage = target > 0 ? Math.min(100, Math.round((committed / target) * 100)) : 0;
  const price = currentPrice * quantity;

  useEffect(() => {
    setAmountPi((currentPrice * quantity).toFixed(2));
  }, [currentPrice, quantity]);

  const events: TimelineEvent[] | undefined = persisted
    ? bundle!.events.map(event => ({
        id: event.id,
        date: formatEventDate(event.createdAt),
        title: eventTitle(event.type),
        body: event.message,
      }))
    : undefined;

  const ledgerMembers: LedgerMember[] = persisted
    ? bundle!.members.map(member => ({
        id: member.id,
        userName: member.userName,
        committedQuantity: member.committedQuantity,
        paymentStatus: member.paymentStatus,
        paymentReference: member.paymentReference,
      }))
    : demoMembers.map((member, index) => ({
        id: index + 1,
        userName: member.name,
        committedQuantity: member.qty,
        paymentStatus: member.status,
        paymentReference: member.status === "submitted" ? "seed-tx-kelechi" : `seed-tx-${member.initials.toLowerCase()}`,
      }));

  const joinMutation = trpc.order.join.useMutation();
  const paymentMutation = trpc.order.submitPayment.useMutation();
  const verifyMutation = trpc.order.verifyPayment.useMutation();
  const statusMutation = trpc.order.updateStatus.useMutation();

  const refetchBundle = async () => {
    if (hasNumericId) await byIdQuery.refetch();
    else await activeQuery.refetch();
    await utils.order.active.invalidate();
  };

  const submitJoin = async () => {
    if (!Number.isInteger(quantity) || quantity < 1) {
      toast.error("Choose a quantity of at least 1.");
      return;
    }
    if (!persisted || !order) {
      setPreviewJoined(true);
      toast.success("Preview commitment updated", {
        description: `Preview only — sign in with Pi to save ${quantity} ${unit}s.`,
      });
      return;
    }
    try {
      await joinMutation.mutateAsync({ orderId: order.id, committedQuantity: quantity });
      toast.success(membership ? "Commitment updated" : "Joined the order", {
        description: `You are in for ${quantity} ${unit}s.`,
      });
      await refetchBundle();
    } catch (error) {
      toast.error("Commitment was not saved", {
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const submitPayment = async () => {
    if (!/^\d+(\.\d{1,8})?$/.test(amountPi) || Number(amountPi) <= 0) {
      toast.error("Add a valid positive Pi amount.");
      return;
    }
    if (transactionReference.trim().length < 4) {
      toast.error("Add a valid transaction reference.");
      return;
    }
    if (!persisted || !order) {
      toast.error("Preview only — sign in with Pi to submit a payment reference.");
      return;
    }
    try {
      const result = await paymentMutation.mutateAsync({
        orderId: order.id,
        amountPi,
        transactionReference: transactionReference.trim(),
      });
      setPaymentStatus(result.status);
      toast.success(result.status === "verified" ? "Payment already verified" : "Payment reference recorded", {
        description:
          result.status === "verified"
            ? "This commitment already has a verified payment."
            : "Waiting for supported verification or organizer review.",
      });
      await refetchBundle();
    } catch (error) {
      toast.error("Payment reference was not submitted", {
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const startPiPayment = async () => {
    if (!persisted || !order) {
      toast.error("Preview only — sign in with Pi and load the persisted order before paying.");
      return;
    }
    if (!/^\d+(\.\d{1,8})?$/.test(amountPi) || Number(amountPi) <= 0) {
      toast.error("Enter a valid positive Pi amount before opening Pi Wallet.");
      return;
    }
    setPiBusy(true);
    try {
      await joinMutation.mutateAsync({ orderId: order.id, committedQuantity: quantity });
      const auth = await authenticateWithPi();
      const token = getPiAccessToken() ?? auth.accessToken;
      createPiPayment(
        {
          amount: Number(amountPi),
          memo: `${productName} · GroupCart order`,
          metadata: { orderId: order.id, quantity, app: "groupcart" },
        },
        {
          onReadyForServerApproval: async paymentId => {
            const response = await fetch("/api/pi/payments/approve", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ paymentId }),
            });
            if (!response.ok) throw new Error((await response.json()).error ?? "Pi payment approval failed.");
          },
          onReadyForServerCompletion: async (paymentId, txid) => {
            const response = await fetch("/api/pi/payments/complete", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ paymentId, txid }),
            });
            if (!response.ok) throw new Error((await response.json()).error ?? "Pi payment verification failed.");
            setPiBusy(false);
            setPaymentStatus("verified");
            setTransactionReference(txid);
            toast.success("Pi payment verified", {
              description: "Pi confirmed the blockchain transaction and saved the verified status.",
            });
            await refetchBundle();
          },
          onCancel: () => {
            setPiBusy(false);
            toast.message("Pi payment cancelled");
          },
          onError: error => {
            setPiBusy(false);
            toast.error("Pi payment failed", { description: error.message });
          },
        }
      );
    } catch (error) {
      setPiBusy(false);
      toast.error("Pi payment could not start", {
        description: error instanceof Error ? error.message : "Try again inside Pi Browser.",
      });
    }
  };

  const handleVerify = async (memberId: number) => {
    if (!order) return;
    setVerifyingId(memberId);
    try {
      await verifyMutation.mutateAsync({ orderId: order.id, memberId });
      toast.success("Payment verified", { description: "The participant record now shows Verified." });
      await refetchBundle();
    } catch (error) {
      toast.error("Payment could not be verified", {
        description: error instanceof Error ? error.message : "Try again.",
      });
    } finally {
      setVerifyingId(null);
    }
  };

  const handleStatusChange = async (next: Exclude<OrderStatus, "draft">) => {
    if (!order) return;
    try {
      await statusMutation.mutateAsync({ orderId: order.id, status: next });
      toast.success("Order status updated", { description: `Moved to ${ORDER_STATUS_LABELS[next]}.` });
      await refetchBundle();
    } catch (error) {
      toast.error("Order status was not changed", {
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Order link copied");
    } catch {
      toast.error("Could not copy the order link");
    }
  };

  const availableTransitions: Exclude<OrderStatus, "draft">[] =
    persisted && order && isOrganizer
      ? (ORDER_TRANSITIONS[order.status as OrderStatus] as Exclude<OrderStatus, "draft">[])
      : [];

  return (
    <div className="app-shell">
      <AppNav active="Overview" />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="mobile-app-header">
          <button className="icon-button" aria-label="Back to dashboard" onClick={() => navigate("/app")}>
            <ArrowLeft size={18} />
          </button>
          <div className="text-center">
            <div className="eyebrow">Order workspace</div>
            <div className="text-sm font-black text-[#242238]">{order?.id ?? params?.id ?? demoOrder.id}</div>
          </div>
          <button className="icon-button" aria-label="Copy order link" onClick={() => void copyLink()}>
            <Copy size={17} />
          </button>
        </header>

        <main className="container w-full flex-1 pb-24 pt-5 sm:pt-8 lg:pb-10">
          <button
            className="mb-6 hidden items-center gap-2 text-sm font-bold text-[#77738C] lg:flex"
            onClick={() => navigate("/app")}
          >
            <ArrowLeft size={16} /> Back to overview
          </button>

          {demoFallback && (
            <DemoBanner
              message={
                errorCode === "PRECONDITION_FAILED"
                  ? "Demo preview — connect a database to join, pay, and manage this order."
                  : "Demo preview — sign in with Pi to join, pay, and manage this order."
              }
            />
          )}

          {loading && (
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
              <div className="space-y-5">
                <SkeletonCard lines={5} />
                <SkeletonCard lines={4} />
                <SkeletonCard lines={4} />
              </div>
              <div className="space-y-5">
                <SkeletonCard lines={4} />
                <SkeletonCard lines={3} />
              </div>
            </div>
          )}

          {hardError && (
            <ErrorPanel
              title={errorCode === "NOT_FOUND" ? "Order not found" : "Could not load this order"}
              message={
                errorCode === "NOT_FOUND"
                  ? "This order does not exist or is no longer available. Return to the dashboard to view your active order."
                  : query.error?.message ?? "The order service did not respond."
              }
              onRetry={() => void query.refetch()}
            />
          )}

          {!loading && !hardError && (persisted || demoFallback) && (
            <>
              <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={status} />
                    <span className="text-xs font-semibold text-[#77738C]">Lagos Makers Circle</span>
                    {persisted && <span className="text-xs font-semibold text-[#77738C]">· {supplierName}</span>}
                  </div>
                  <h1 className="display-md mt-3">{productName}</h1>
                  <p className="mt-2 text-sm text-[#77738C]">{productDescription}</p>
                </div>
                <div className="text-left sm:text-right">
                  <div className="eyebrow">Current price</div>
                  <div className="mt-1 text-3xl font-black tracking-[-0.06em] text-[#5F4BC2]">
                    π {formatPi(currentPrice)}
                  </div>
                  <div className="text-xs font-semibold text-[#77738C]">per {unit}</div>
                </div>
              </div>

              <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div className="space-y-5">
                  <div className="clay-card clay-card-lavender p-5 sm:p-7">
                    <div className="mb-6 flex items-center justify-between gap-4">
                      <div>
                        <div className="eyebrow">Threshold pricing</div>
                        <h2 className="mt-1 text-xl font-black tracking-[-0.04em] text-[#242238]">
                          Your circle is moving together
                        </h2>
                      </div>
                      <div className="rounded-2xl bg-white/70 px-3 py-2 text-sm font-black text-[#5F4BC2]">
                        {percentage}%
                      </div>
                    </div>
                    <ThresholdRibbon
                      committed={committed}
                      target={target}
                      minimum={minimum}
                      nextThreshold={nextThreshold}
                      nextPrice={nextPrice}
                      unit={unit}
                    />
                    <div className="mt-6 grid gap-2 sm:grid-cols-3">
                      {sortedTiers.map((tier, index) => {
                        const isActive = activeTier?.minimumQuantity === tier.minimumQuantity;
                        return (
                          <div
                            className={`rounded-2xl border p-3 ${
                              isActive ? "border-[#8B78E6] bg-white/80" : "border-transparent bg-white/45"
                            }`}
                            key={`${tier.minimumQuantity}-${tier.label ?? index}`}
                          >
                            <div className="text-xs font-bold text-[#77738C]">{tier.label ?? `Tier ${index + 1}`}</div>
                            <div className="mt-1 text-lg font-black text-[#242238]">π {formatPi(tierPrice(tier))}</div>
                            <div className="text-xs text-[#77738C]">from {tier.minimumQuantity} {unit}s</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="clay-card p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="eyebrow">Your commitment</div>
                        <h2 className="mt-1 text-xl font-black tracking-[-0.04em] text-[#242238]">
                          Choose your quantity
                        </h2>
                      </div>
                      {(membership || (!persisted && previewJoined)) && (
                        <StatusPill status={membership?.paymentStatus ?? "not_started"} />
                      )}
                    </div>
                    <div className="mt-6 flex items-center justify-between rounded-[22px] bg-[#F7F5FC] p-3">
                      <button
                        className="icon-button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      >
                        <Minus size={17} />
                      </button>
                      <div className="text-center">
                        <div className="text-4xl font-black tracking-[-0.08em] text-[#242238]">{quantity}</div>
                        <div className="text-xs font-semibold text-[#77738C]">
                          {unit}s · π {formatPi(price)}
                        </div>
                      </div>
                      <button
                        className="icon-button"
                        aria-label="Increase quantity"
                        onClick={() => setQuantity(Math.min(1000, quantity + 1))}
                      >
                        <Plus size={17} />
                      </button>
                    </div>
                    <button
                      className="primary-button mt-5 w-full"
                      onClick={() => void submitJoin()}
                      disabled={joinMutation.isPending}
                    >
                      {joinMutation.isPending
                        ? "Saving commitment…"
                        : membership || (!persisted && previewJoined)
                          ? "Update commitment"
                          : "Join this order"}{" "}
                      <ArrowRight size={16} />
                    </button>
                    <p className="mt-3 text-center text-xs leading-5 text-[#77738C]">
                      {persisted
                        ? "You can change your quantity while the order is open and before the deadline."
                        : "Preview only. Sign in with Pi to save your commitment to the database."}
                    </p>
                  </div>

                  {isOrganizer && persisted && order && (
                    <div className="clay-card p-5 sm:p-6">
                      <div className="eyebrow">Organizer controls</div>
                      <h2 className="mt-1 text-xl font-black tracking-[-0.04em] text-[#242238]">Order lifecycle</h2>
                      <p className="mt-2 text-sm leading-6 text-[#77738C]">
                        Current state: <strong className="text-[#242238]">{ORDER_STATUS_LABELS[order.status as OrderStatus]}</strong>.
                        Transitions are validated on the server and recorded in the order timeline.
                      </p>
                      {availableTransitions.length > 0 ? (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {availableTransitions.map(next => (
                            <button
                              key={next}
                              className={next === "closed" ? "outline-button" : "primary-button"}
                              onClick={() => void handleStatusChange(next)}
                              disabled={statusMutation.isPending}
                            >
                              {statusMutation.isPending ? "Updating…" : ORDER_STATUS_LABELS[next]}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-4 rounded-2xl bg-[#ECEAF2] p-3 text-xs font-bold text-[#77738C]">
                          This order is closed. No further lifecycle transitions are available.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="clay-card p-5 sm:p-6">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <div className="eyebrow">Participant ledger</div>
                        <h2 className="mt-1 text-xl font-black tracking-[-0.04em] text-[#242238]">
                          {persisted && isOrganizer ? "Who is in this order" : "Seeded participants preview"}
                        </h2>
                      </div>
                      {!persisted && (
                        <span className="text-xs font-semibold text-[#77738C]">Read-only preview</span>
                      )}
                    </div>
                    <div className="mt-5">
                      <LedgerTable
                        members={ledgerMembers}
                        unit={unit}
                        canVerify={persisted && isOrganizer}
                        onVerify={memberId => void handleVerify(memberId)}
                        verifyingId={verifyingId}
                      />
                    </div>
                    {!persisted && (
                      <p className="mt-3 text-xs leading-5 text-[#77738C]">
                        Sign in as the organizer to review and verify submitted payment references.
                      </p>
                    )}
                  </div>

                  <div className="clay-card p-5 sm:p-6">
                    <div className="eyebrow">Order activity</div>
                    <h2 className="mt-1 text-xl font-black tracking-[-0.04em] text-[#242238]">
                      A visible shared timeline
                    </h2>
                    <div className="mt-6">
                      <Timeline events={events} />
                    </div>
                  </div>
                </div>

                <aside className="space-y-5">
                  <PaymentCard
                    status={paymentStatus}
                    amountPi={amountPi}
                    transactionReference={transactionReference}
                    onAmountChange={setAmountPi}
                    onReferenceChange={setTransactionReference}
                    onAction={() => void submitPayment()}
                    onPiPay={() => void startPiPayment()}
                    submitting={paymentMutation.isPending}
                    piBusy={piBusy}
                  />
                  <div className="clay-card clay-card-mint p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="eyebrow text-[#4E765B]">Pickup terms</div>
                        <h3 className="mt-2 text-lg font-black tracking-[-0.03em] text-[#242238]">
                          Ready when the order closes
                        </h3>
                      </div>
                      <div className="rounded-2xl bg-white/75 p-3 text-[#4E765B]">
                        <MapPin size={18} />
                      </div>
                    </div>
                    <div className="mt-5 space-y-3 text-sm">
                      <div className="flex items-center gap-3 text-[#5D596F]">
                        <CalendarDays size={16} />
                        <span>{pickupWindow}</span>
                      </div>
                      <div className="flex items-center gap-3 text-[#5D596F]">
                        <MapPin size={16} />
                        <span>{pickupLocation}</span>
                      </div>
                      {persisted && (
                        <div className="flex items-center gap-3 text-[#5D596F]">
                          <CalendarDays size={16} />
                          <span>Order deadline {deadline}</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-5 flex gap-2 rounded-2xl bg-white/65 p-3 text-xs leading-5 text-[#4E765B]">
                      <ShieldCheck size={16} className="mt-0.5 shrink-0" />
                      <span>
                        Pickup is organizer-managed. GroupCart shows the plan; it does not verify the physical handoff.
                      </span>
                    </div>
                  </div>
                </aside>
              </div>
            </>
          )}
        </main>
        <MobileTabs active="Orders" />
      </div>
    </div>
  );
}
