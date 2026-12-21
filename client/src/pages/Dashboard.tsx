import { ArrowRight, Bell, ChevronRight, MapPin, Plus, TrendingUp } from "lucide-react";
import { useLocation } from "wouter";
import {
  AppNav,
  DemoBanner,
  EmptyState,
  ErrorPanel,
  MemberStack,
  MobileTabs,
  SectionHeading,
  SkeletonCard,
  StatusPill,
  ThresholdRibbon,
  Timeline,
  avatarColor,
  demoMembers,
  demoOrder,
  demoTiers,
  type TimelineEvent,
} from "@/components/groupcart";
import { trpc } from "@/lib/trpc";
import {
  formatEventDate,
  formatPi,
  formatShortDate,
  initialsFor,
  selectActiveTier,
  selectNextTier,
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

export default function Dashboard() {
  const [, navigate] = useLocation();
  const activeQuery = trpc.order.active.useQuery(undefined, { retry: false, staleTime: 15_000 });
  const meQuery = trpc.auth.me.useQuery(undefined, { retry: false, staleTime: 60_000 });
  const persisted = activeQuery.data ?? null;
  const order = persisted?.order;
  const errorCode = activeQuery.error?.data?.code;
  const demoFallback =
    !activeQuery.isLoading &&
    !persisted &&
    (errorCode === "UNAUTHORIZED" || errorCode === "PRECONDITION_FAILED");
  const hardError = activeQuery.isError && !demoFallback;

  const tiers = persisted?.tiers ?? demoTiers;
  const committed = order?.committedQuantity ?? demoOrder.committed;
  const target = order?.targetQuantity ?? demoOrder.target;
  const minimum = order?.minimumQuantity ?? demoOrder.minimum;
  const unit = order?.unitLabel ?? demoOrder.unit;
  const activeTier = selectActiveTier(tiers, committed);
  const nextTier = selectNextTier(tiers, committed);
  const currentPrice = tierPrice(activeTier) || demoOrder.currentPrice;
  const nextPrice = nextTier ? tierPrice(nextTier) : null;
  const nextThreshold = nextTier?.minimumQuantity ?? null;
  const productName = order?.productName ?? demoOrder.product;
  const supplierName = order?.supplierName ?? demoOrder.supplier;
  const status = order?.status ?? "open";
  const pickupWindow = order?.pickupWindow ?? demoOrder.pickup;
  const pickupLocation = order?.pickupLocation ?? demoOrder.location;
  const pickupShort = pickupWindow.split("·")[0]?.trim() || pickupWindow;
  const deadline = order ? formatShortDate(order.orderDeadline) : demoOrder.deadline;
  const memberStack = persisted
    ? persisted.members.map((member, index) => ({
        initials: initialsFor(member.userName),
        name: member.userName,
        color: avatarColor(index),
      }))
    : demoMembers;
  const memberCount = persisted ? persisted.members.length : 23;
  const events: TimelineEvent[] | undefined = persisted
    ? persisted.events.map(event => ({
        id: event.id,
        date: formatEventDate(event.createdAt),
        title: eventTitle(event.type),
        body: event.message,
      }))
    : undefined;
  const myMembership = persisted?.viewer.membership ?? null;
  const firstName = meQuery.data?.name?.trim().split(/\s+/)[0];
  const orderHref = `/app/order/${order?.id ?? demoOrder.id}`;
  const demoMessage =
    errorCode === "PRECONDITION_FAILED"
      ? "Demo preview — connect a database to create and persist community orders."
      : "Demo preview — sign in with Pi to load and save your community order.";

  return (
    <div className="app-shell">
      <AppNav active="Overview" />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden items-center justify-between border-b border-[#E7E3F2] bg-white/65 px-8 py-5 lg:flex">
          <div>
            <div className="eyebrow">Lagos Makers Circle</div>
            <h1 className="mt-1 text-xl font-black tracking-[-0.04em] text-[#242238]">
              {firstName ? `Good to see you, ${firstName}.` : "Your community order."}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button className="icon-button" aria-label="Notifications">
              <Bell size={17} />
            </button>
            <span className="soft-badge">{persisted ? "Saved order" : "Pilot preview"}</span>
          </div>
        </header>

        <main className="container w-full flex-1 pb-24 pt-6 sm:pt-8 lg:pb-10">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <div className="eyebrow">Overview</div>
              <h1 className="display-md mt-2">Your community order</h1>
              <p className="mt-2 text-sm text-[#77738C]">One active order, one shared source of truth.</p>
            </div>
            <button className="primary-button hidden sm:flex" onClick={() => navigate("/app/create")}>
              <Plus size={16} /> Create order
            </button>
          </div>

          {demoFallback && <DemoBanner message={demoMessage} />}

          {activeQuery.isLoading && (
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-5">
                <SkeletonCard lines={5} />
                <div className="grid gap-5 sm:grid-cols-3">
                  <SkeletonCard lines={2} />
                  <SkeletonCard lines={2} />
                  <SkeletonCard lines={2} />
                </div>
              </div>
              <div className="space-y-5">
                <SkeletonCard lines={3} />
                <SkeletonCard lines={3} />
              </div>
            </div>
          )}

          {hardError && (
            <ErrorPanel
              title="Could not load your order"
              message={activeQuery.error?.message ?? "The order service did not respond."}
              onRetry={() => void activeQuery.refetch()}
            />
          )}

          {!activeQuery.isLoading && !hardError && activeQuery.isSuccess && !activeQuery.data && (
            <EmptyState
              title="No active order yet"
              body="Create one focused group order for your community: one supplier, one product, one pickup point."
              action={
                <button className="primary-button" onClick={() => navigate("/app/create")}>
                  <Plus size={16} /> Create the first order
                </button>
              }
            />
          )}

          {!activeQuery.isLoading && !hardError && (persisted || demoFallback) && (
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-5">
                <div className="clay-card clay-card-lavender p-5 sm:p-7">
                  <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill status={status} />
                        <span className="text-xs font-semibold text-[#77738C]">
                          {persisted ? `Deadline ${deadline}` : "Preview order"}
                        </span>
                        {persisted && <span className="status-pill status-verified">Saved to database</span>}
                      </div>
                      <h2 className="display-sm mt-4">{productName}</h2>
                      <p className="mt-2 max-w-lg text-sm leading-6 text-[#77738C]">
                        {supplierName} · Lagos Makers Circle
                      </p>
                    </div>
                    <div className="rounded-[22px] bg-white/75 p-4 text-center shadow-[0_10px_24px_rgba(95,75,194,0.08)]">
                      <div className="eyebrow">Current</div>
                      <div className="mt-1 text-2xl font-black text-[#5F4BC2]">π {formatPi(currentPrice)}</div>
                      <div className="text-xs text-[#77738C]">per {unit}</div>
                    </div>
                  </div>
                  <div className="mt-7">
                    <ThresholdRibbon
                      committed={committed}
                      target={target}
                      minimum={minimum}
                      nextThreshold={nextThreshold}
                      nextPrice={nextPrice}
                      unit={unit}
                    />
                  </div>
                  <div className="mt-7 flex flex-col justify-between gap-4 border-t border-[#DCD6F2] pt-5 sm:flex-row sm:items-center">
                    <MemberStack members={memberStack} count={memberCount} />
                    <button className="outline-button" onClick={() => navigate(orderHref)}>
                      Open order <ArrowRight size={15} />
                    </button>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-3">
                  <div className="stat-card">
                    <div className="stat-icon stat-icon-lavender">
                      <TrendingUp size={17} />
                    </div>
                    <div className="eyebrow mt-4">Committed</div>
                    <div className="stat-value">{committed}</div>
                    <div className="stat-caption">of {target} {unit}s</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon stat-icon-mint">
                      <MapPin size={17} />
                    </div>
                    <div className="eyebrow mt-4">Pickup</div>
                    <div className="stat-value text-lg">{pickupShort}</div>
                    <div className="stat-caption">{pickupLocation}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon stat-icon-coral">
                      <Bell size={17} />
                    </div>
                    <div className="eyebrow mt-4">{nextPrice == null ? "Pricing" : "Next price"}</div>
                    <div className="stat-value text-lg">
                      {nextPrice == null ? "Best unlocked" : `π ${formatPi(nextPrice)}`}
                    </div>
                    <div className="stat-caption">
                      {nextThreshold == null ? "top tier reached" : `${Math.max(0, nextThreshold - committed)} ${unit}s away`}
                    </div>
                  </div>
                </div>

                <div className="clay-card p-5 sm:p-6">
                  <SectionHeading
                    eyebrow="Order activity"
                    title="The latest from your circle"
                    action={
                      <button className="text-sm font-bold text-[#5F4BC2]" onClick={() => navigate(orderHref)}>
                        View order <ChevronRight className="inline" size={15} />
                      </button>
                    }
                  />
                  <Timeline events={events} />
                </div>
              </div>

              <aside className="space-y-5">
                <div className="clay-card p-5">
                  <div className="eyebrow">Pickup plan</div>
                  <h3 className="mt-2 text-lg font-black tracking-[-0.03em] text-[#242238]">{pickupShort}</h3>
                  <p className="mt-1 text-sm text-[#77738C]">{pickupWindow} · {pickupLocation}</p>
                  <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#DDF6EA] px-3 py-3 text-xs font-bold text-[#4E765B]">
                    <MapPin size={15} /> Organizer-managed pickup
                  </div>
                </div>

                {myMembership ? (
                  <div className="clay-card clay-card-mint p-5">
                    <div className="eyebrow text-[#4E765B]">Your commitment</div>
                    <div className="mt-2 flex items-end justify-between gap-3">
                      <div>
                        <span className="text-4xl font-black tracking-[-0.07em] text-[#242238]">
                          {myMembership.committedQuantity}
                        </span>
                        <span className="ml-2 text-sm font-bold text-[#77738C]">{unit}s</span>
                      </div>
                      <StatusPill status={myMembership.paymentStatus} />
                    </div>
                    <p className="mt-3 text-xs leading-5 text-[#77738C]">
                      {myMembership.paymentStatus === "verified"
                        ? "Your payment is verified. Keep this record for pickup."
                        : myMembership.paymentStatus === "submitted"
                          ? "You are in. Your payment reference is waiting for verification."
                          : "You are in. Complete your Pi payment from the order workspace."}
                    </p>
                    <button
                      className="mt-4 flex items-center gap-1 text-sm font-extrabold text-[#4E765B]"
                      onClick={() => navigate(orderHref)}
                    >
                      Review commitment <ArrowRight size={15} />
                    </button>
                  </div>
                ) : (
                  <div className="clay-card clay-card-mint p-5">
                    <div className="eyebrow text-[#4E765B]">Your commitment</div>
                    <h3 className="mt-2 text-lg font-black tracking-[-0.03em] text-[#242238]">
                      {persisted ? "You have not joined yet" : "Preview commitment"}
                    </h3>
                    <p className="mt-2 text-xs leading-5 text-[#77738C]">
                      {persisted
                        ? "Open the order workspace to choose a quantity and join this community order."
                        : "Sign in with Pi to join the seeded order and persist your commitment."}
                    </p>
                    <button
                      className="mt-4 flex items-center gap-1 text-sm font-extrabold text-[#4E765B]"
                      onClick={() => navigate(orderHref)}
                    >
                      {persisted ? "Join this order" : "Preview order"} <ArrowRight size={15} />
                    </button>
                  </div>
                )}

                <button className="outline-button w-full justify-center sm:hidden" onClick={() => navigate("/app/create")}>
                  <Plus size={16} /> Create order
                </button>
              </aside>
            </div>
          )}
        </main>
        <MobileTabs active="Orders" />
      </div>
    </div>
  );
}
