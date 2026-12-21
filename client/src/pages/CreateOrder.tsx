import { ArrowLeft, ArrowRight, MapPin, Plus, Sparkles, Trash2, TrendingUp } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { AppNav, DemoBanner, ErrorPanel, MobileTabs } from "@/components/groupcart";
import { trpc } from "@/lib/trpc";

function defaultDeadline() {
  return new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

type TierDraft = { minimumQuantity: string; pricePerUnitPi: string; label: string };

export default function CreateOrder() {
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const communityQuery = trpc.community.current.useQuery(undefined, { retry: false, staleTime: 60_000 });
  const [productName, setProductName] = useState("Braided USB-C cable");
  const [supplierName, setSupplierName] = useState("Kora Supply Co.");
  const [productDescription, setProductDescription] = useState(
    "Durable 2m cables for the community's shared workshop kits."
  );
  const [unitLabel, setUnitLabel] = useState("cable");
  const [minimumQuantity, setMinimumQuantity] = useState("50");
  const [targetQuantity, setTargetQuantity] = useState("100");
  const [orderDeadline, setOrderDeadline] = useState(defaultDeadline());
  const [pickupLocation, setPickupLocation] = useState("Yaba Community Workshop");
  const [pickupWindow, setPickupWindow] = useState("Saturday · 10:00–12:00");
  const [tiers, setTiers] = useState<TierDraft[]>([
    { minimumQuantity: "0", pricePerUnitPi: "2.80", label: "Starter" },
    { minimumQuantity: "50", pricePerUnitPi: "2.40", label: "Circle" },
    { minimumQuantity: "80", pricePerUnitPi: "2.10", label: "Best price" },
  ]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const createMutation = trpc.order.create.useMutation({
    onSuccess: async ({ id }) => {
      await utils.order.active.invalidate();
      await utils.community.current.invalidate();
      toast.success("Order created", {
        description: "Open the order workspace to review it and open it to the community.",
      });
      navigate(`/app/order/${id}`);
    },
    onError: error => {
      toast.error("Order was not created", { description: error.message });
    },
  });

  const updateTier = (index: number, patch: Partial<TierDraft>) => {
    setTiers(prev => prev.map((tier, i) => (i === index ? { ...tier, ...patch } : tier)));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setValidationError(null);
    const minimum = Number(minimumQuantity);
    const target = Number(targetQuantity);
    if (productName.trim().length < 2 || supplierName.trim().length < 2) {
      setValidationError("Add a product name and supplier name with at least 2 characters.");
      return;
    }
    if (!unitLabel.trim()) {
      setValidationError("Add a unit label such as cable, bag, or box.");
      return;
    }
    if (!Number.isInteger(minimum) || !Number.isInteger(target) || minimum < 1 || target < 1) {
      setValidationError("Minimum and target quantities must be whole numbers of at least 1.");
      return;
    }
    if (minimum > target) {
      setValidationError("Minimum quantity cannot exceed the target quantity.");
      return;
    }
    const deadline = new Date(`${orderDeadline}T23:59:00`);
    if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= Date.now()) {
      setValidationError("Choose an order deadline in the future.");
      return;
    }
    if (!pickupLocation.trim() || !pickupWindow.trim()) {
      setValidationError("Add a pickup location and pickup window.");
      return;
    }
    if (tiers.length === 0) {
      setValidationError("Add at least one price tier.");
      return;
    }
    const parsedTiers: TierDraft[] = [];
    for (let index = 0; index < tiers.length; index++) {
      const tier = tiers[index];
      const tierMin = Number(tier.minimumQuantity);
      const tierPrice = tier.pricePerUnitPi.trim();
      if (!Number.isInteger(tierMin) || tierMin < 0) {
        setValidationError(`Tier ${index + 1} needs a whole-number minimum quantity of 0 or more.`);
        return;
      }
      if (!/^\d+(\.\d{1,8})?$/.test(tierPrice) || Number(tierPrice) <= 0) {
        setValidationError(`Tier ${index + 1} needs a positive Pi price with up to 8 decimals.`);
        return;
      }
      parsedTiers.push({
        minimumQuantity: String(tierMin),
        pricePerUnitPi: tierPrice,
        label: tier.label.trim() || `Tier ${index + 1}`,
      });
    }
    const community = communityQuery.data;
    if (!community) {
      setValidationError("Sign in with Pi and load your community before creating an order.");
      return;
    }
    createMutation.mutate({
      communityId: community.id,
      supplierName: supplierName.trim(),
      productName: productName.trim(),
      productDescription: productDescription.trim() || undefined,
      unitLabel: unitLabel.trim(),
      minimumQuantity: minimum,
      targetQuantity: target,
      orderDeadline: deadline,
      pickupLocation: pickupLocation.trim(),
      pickupWindow: pickupWindow.trim(),
      tiers: parsedTiers.map(tier => ({
        minimumQuantity: Number(tier.minimumQuantity),
        pricePerUnitPi: tier.pricePerUnitPi,
        label: tier.label,
      })),
    });
  };

  const communityUnavailable = communityQuery.isError;

  return (
    <div className="app-shell">
      <AppNav active="Create order" />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="mobile-app-header">
          <button className="icon-button" aria-label="Back to dashboard" onClick={() => navigate("/app")}>
            <ArrowLeft size={18} />
          </button>
          <div className="text-center">
            <div className="eyebrow">Organizer flow</div>
            <div className="text-sm font-black text-[#242238]">Create an order</div>
          </div>
          <div className="w-9" />
        </header>

        <main className="container w-full max-w-4xl flex-1 pb-24 pt-5 sm:pt-8 lg:pb-10">
          <div className="mb-7">
            <div className="eyebrow">New group order</div>
            <h1 className="display-md mt-2">Give the circle one clear plan.</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#77738C]">
              Keep the first order focused: one supplier, one non-perishable product, one pickup point.
            </p>
            {communityQuery.data && (
              <p className="mt-3 text-xs font-bold text-[#4E765B]">
                Creating for {communityQuery.data.name} · saved to the database
              </p>
            )}
          </div>

          {communityUnavailable && (
            <DemoBanner message="Sign in with Pi to load your community and save a new order." />
          )}
          {communityQuery.isLoading && (
            <p className="mb-5 rounded-2xl bg-white/70 p-3 text-xs font-bold text-[#77738C]">
              Preparing your community workspace…
            </p>
          )}
          {validationError && (
            <div className="mb-5">
              <ErrorPanel title="Check the order details" message={validationError} />
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <section className="clay-card p-5 sm:p-7">
              <div className="section-kicker">
                <Sparkles size={15} /> Product and supplier
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <label className="field-label">
                  Product name
                  <input
                    className="field-input"
                    value={productName}
                    onChange={event => setProductName(event.target.value)}
                    maxLength={160}
                    required
                  />
                </label>
                <label className="field-label">
                  Supplier name
                  <input
                    className="field-input"
                    value={supplierName}
                    onChange={event => setSupplierName(event.target.value)}
                    maxLength={160}
                    required
                  />
                </label>
                <label className="field-label sm:col-span-2">
                  Description
                  <textarea
                    className="field-input min-h-24"
                    value={productDescription}
                    onChange={event => setProductDescription(event.target.value)}
                    maxLength={1000}
                  />
                </label>
                <label className="field-label">
                  Unit label
                  <input
                    className="field-input"
                    value={unitLabel}
                    onChange={event => setUnitLabel(event.target.value)}
                    maxLength={60}
                    required
                  />
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <label className="field-label">
                    Minimum quantity
                    <input
                      className="field-input"
                      type="number"
                      min={1}
                      value={minimumQuantity}
                      onChange={event => setMinimumQuantity(event.target.value)}
                    />
                  </label>
                  <label className="field-label">
                    Target quantity
                    <input
                      className="field-input"
                      type="number"
                      min={1}
                      value={targetQuantity}
                      onChange={event => setTargetQuantity(event.target.value)}
                    />
                  </label>
                </div>
              </div>
            </section>

            <section className="clay-card p-5 sm:p-7">
              <div className="section-kicker">
                <TrendingUp size={15} /> Threshold pricing
              </div>
              <p className="mt-2 text-sm text-[#77738C]">
                The group unlocks a lower Pi price when it reaches each quantity.
              </p>
              <div className="mt-5 space-y-3">
                {tiers.map((tier, index) => (
                  <div className="tier-row" key={index}>
                    <label className="field-label">
                      From quantity
                      <input
                        className="field-input"
                        type="number"
                        min={0}
                        value={tier.minimumQuantity}
                        onChange={event => updateTier(index, { minimumQuantity: event.target.value })}
                      />
                    </label>
                    <label className="field-label">
                      Pi per unit
                      <input
                        className="field-input"
                        inputMode="decimal"
                        value={tier.pricePerUnitPi}
                        onChange={event => updateTier(index, { pricePerUnitPi: event.target.value })}
                      />
                    </label>
                    <label className="field-label">
                      Label
                      <input
                        className="field-input"
                        value={tier.label}
                        onChange={event => updateTier(index, { label: event.target.value })}
                        maxLength={80}
                      />
                    </label>
                    <button
                      type="button"
                      className="icon-button tier-remove"
                      aria-label={`Remove tier ${index + 1}`}
                      onClick={() => setTiers(prev => prev.filter((_, i) => i !== index))}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="outline-button"
                  onClick={() =>
                    setTiers(prev => [...prev, { minimumQuantity: "100", pricePerUnitPi: "1.95", label: "Top tier" }])
                  }
                >
                  <Plus size={16} /> Add price tier
                </button>
              </div>
            </section>

            <section className="clay-card p-5 sm:p-7">
              <div className="section-kicker">
                <MapPin size={15} /> Timing and pickup
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <label className="field-label">
                  Order deadline
                  <input
                    className="field-input"
                    type="date"
                    value={orderDeadline}
                    onChange={event => setOrderDeadline(event.target.value)}
                  />
                </label>
                <label className="field-label">
                  Pickup window
                  <input
                    className="field-input"
                    value={pickupWindow}
                    onChange={event => setPickupWindow(event.target.value)}
                    maxLength={160}
                  />
                </label>
                <label className="field-label sm:col-span-2">
                  Pickup location
                  <input
                    className="field-input"
                    value={pickupLocation}
                    onChange={event => setPickupLocation(event.target.value)}
                    maxLength={240}
                  />
                </label>
              </div>
            </section>

            <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
              <button type="button" className="outline-button" onClick={() => navigate("/app")}>
                Cancel
              </button>
              <button
                type="submit"
                className="primary-button"
                disabled={createMutation.isPending || !communityQuery.data}
              >
                {createMutation.isPending ? "Creating order…" : "Create order"} <ArrowRight size={16} />
              </button>
            </div>
          </form>
        </main>
        <MobileTabs active="Orders" />
      </div>
    </div>
  );
}
