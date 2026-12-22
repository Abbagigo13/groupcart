import {
  ArrowRight,
  Check,
  Code2,
  CreditCard,
  Database,
  FileText,
  LockKeyhole,
  MapPin,
  Package,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import ParticleField from "@/components/ParticleField";
import { AnimatedNumber, Reveal } from "@/components/motion";
import {
  CopyCode,
  FAQItem,
  FeatureCard,
  OrderHeroCard,
  PublicNav,
  SectionHeading,
  ThresholdRibbon,
  TrustNote,
  demoOrder,
  demoTiers,
} from "@/components/groupcart";
import { formatPi, selectActiveTier, selectNextTier, tierPrice } from "@shared/groupcart";

const steps = [
  ["01", "Create one clear order", "An organizer adds one product, one supplier, quantity thresholds, a deadline, and a pickup plan."],
  ["02", "Let the circle join", "Members choose a quantity and watch the group move toward the next price."],
  ["03", "Record the payment state", "Pi is the community payment rail. The app keeps submitted and verified states separate."],
  ["04", "Pick up together", "Everyone sees the same pickup terms and the organizer closes the order when the handoff is done."],
];

const useCases = [
  {
    icon: <Users size={19} />,
    title: "Community bulk buys",
    body: "Churches, estates, cooperatives, and friend circles coordinate one shared order without spreadsheet reconciliation.",
  },
  {
    icon: <Package size={19} />,
    title: "Makerspaces and workshops",
    body: "Shared kits and consumables unlock lower per-unit prices when the whole workshop commits together.",
  },
  {
    icon: <CreditCard size={19} />,
    title: "Office and team runs",
    body: "One organizer tracks commitments, payment references, and a single pickup window for the whole team.",
  },
  {
    icon: <MapPin size={19} />,
    title: "Pickup-first groups",
    body: "Built for communities with one trusted supplier and one pickup point — no delivery marketplace required.",
  },
];

const trustPoints = [
  {
    icon: <LockKeyhole size={19} />,
    title: "Non-custodial by design",
    body: "GroupCart never holds Pi, operates escrow, or promises refunds. It records and displays order and payment states.",
  },
  {
    icon: <ShieldCheck size={19} />,
    title: "No passphrases, ever",
    body: "Payments happen through the official Pi Browser SDK. GroupCart never asks for a wallet passphrase or private key.",
  },
  {
    icon: <Check size={19} />,
    title: "Submitted is not verified",
    body: "A pasted transaction reference stays Submitted until Pi confirms the blockchain transaction or the organizer reviews it.",
  },
  {
    icon: <MapPin size={19} />,
    title: "Organizer-managed pickup",
    body: "The app shows the pickup plan and readiness state. It does not claim to verify physical fulfillment.",
  },
];

export default function Home() {
  const [, navigate] = useLocation();
  const [demoQty, setDemoQty] = useState(72);
  const demoActiveTier = selectActiveTier(demoTiers, demoQty);
  const demoNextTier = selectNextTier(demoTiers, demoQty);
  const demoPrice = tierPrice(demoActiveTier);
  const demoNextPrice = demoNextTier ? tierPrice(demoNextTier) : null;

  return (
    <div className="public-site">
      <PublicNav />
      <main>
        <section className="hero-section">
          <ParticleField className="hero-particles" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="soft-badge">
                <Sparkles size={14} /> A clearer way to buy together
              </div>
              <h1 className="display-xl mt-6">
                Buy together.
                <br />
                <span>Know where it stands.</span>
              </h1>
              <p className="hero-lede">
                GroupCart turns a messy community group order into one shared, Pi-powered commitment. See the quantity,
                the price, the payment state, and the pickup plan at a glance.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button className="primary-button" onClick={() => navigate("/app")}>
                  Explore the live demo <ArrowRight size={17} />
                </button>
                <Link href="/overview" className="outline-button">
                  Read the overview
                </Link>
              </div>
              <div className="hero-stats">
                <div>
                  <AnimatedNumber className="hero-stat-value" value={72} />
                  <span>units committed</span>
                </div>
                <div>
                  <AnimatedNumber className="hero-stat-value" value={23} />
                  <span>members in the circle</span>
                </div>
                <div>
                  <AnimatedNumber className="hero-stat-value" value={2.4} decimals={2} prefix="π " />
                  <span>current price per cable</span>
                </div>
              </div>
              <div className="mt-6 flex items-center gap-3 text-sm font-semibold text-[#77738C]">
                <div className="flex -space-x-2">
                  <span className="member-avatar bg-[#DDF6EA]">AM</span>
                  <span className="member-avatar bg-[#F0ECFF]">KO</span>
                  <span className="member-avatar bg-[#FDE3D9]">SA</span>
                </div>
                <span>Built for real communities, not empty marketplaces.</span>
              </div>
            </div>
            <div className="hero-preview">
              <OrderHeroCard onOpen={() => navigate("/app/order/cables-apr-26")} />
              <div className="floating-clay floating-mint">
                <Users size={16} />
                <span>23 members joined</span>
              </div>
              <div className="floating-clay floating-coral">
                <Check size={16} />
                <span>Payment states stay clear</span>
              </div>
            </div>
          </div>
        </section>

        <section id="overview" className="section-block">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="Overview"
                title="The group order is the product."
                body="GroupCart starts with the one moment communities already have: someone says, “Who else wants one?” We give that moment a shared source of truth."
                action={
                  <Link href="/overview" className="outline-button shrink-0">
                    Full overview <ArrowRight size={15} />
                  </Link>
                }
              />
            </Reveal>
            <Reveal delay={0.05}>
              <div className="problem-grid">
                <div className="problem-card problem-before">
                  <div className="eyebrow">Before GroupCart</div>
                  <h3>Chat threads, screenshots, and guesswork.</h3>
                  <p>
                    Members ask for the current price. Organizers calculate quantities by hand. Payment references
                    disappear inside a busy conversation.
                  </p>
                  <div className="chat-stack">
                    <span>“How many have joined?”</span>
                    <span>“What is the latest price?”</span>
                    <span>“Did you receive my screenshot?”</span>
                  </div>
                </div>
                <div className="problem-card problem-after">
                  <div className="eyebrow">With GroupCart</div>
                  <h3>One shared order, one clear next action.</h3>
                  <p>
                    Everyone sees the same threshold, price, payment status, and pickup terms. The organizer stays in
                    control without being the spreadsheet.
                  </p>
                  <div className="mini-stat-row">
                    <div>
                      <strong>
                        <AnimatedNumber value={72} />
                      </strong>
                      <span>committed</span>
                    </div>
                    <div>
                      <strong>π 2.40</strong>
                      <span>current price</span>
                    </div>
                    <div>
                      <strong>
                        <AnimatedNumber value={8} />
                      </strong>
                      <span>to next tier</span>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="demo" className="section-block section-soft">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="Interactive demonstration"
                title="Move the group quantity. Watch the price unlock."
                body="This is the core GroupCart loop: commitments update threshold progress, and the active price tier follows the highest threshold the group has reached."
              />
            </Reveal>
            <Reveal delay={0.05}>
              <div className="demo-lab">
                <div className="demo-lab-copy">
                  <div className="eyebrow">Threshold simulator</div>
                  <h3 className="display-sm mt-2">
                    {demoQty} {demoOrder.unit}s committed
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#77738C]">
                    Current tier: <strong className="text-[#242238]">{demoActiveTier?.label ?? "Starter"}</strong> at{" "}
                    <strong className="text-[#5F4BC2]">π {formatPi(demoPrice)}</strong> per {demoOrder.unit}.
                    {demoNextTier
                      ? ` Next: ${demoNextTier.label} at π ${formatPi(demoNextPrice ?? 0)} from ${demoNextTier.minimumQuantity} units.`
                      : " The best price is unlocked."}
                  </p>
                  <label className="field-label mt-5">
                    Simulated committed quantity
                    <input
                      className="range-input"
                      type="range"
                      min={0}
                      max={120}
                      step={1}
                      value={demoQty}
                      onChange={event => setDemoQty(Number(event.target.value))}
                    />
                  </label>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {[40, 50, 72, 80, 100].map(value => (
                      <button
                        key={value}
                        className={value === demoQty ? "primary-button compact-button" : "outline-button compact-button"}
                        onClick={() => setDemoQty(value)}
                      >
                        {value} units
                      </button>
                    ))}
                  </div>
                </div>
                <div className="demo-lab-panel">
                  <ThresholdRibbon
                    committed={demoQty}
                    target={demoOrder.target}
                    minimum={demoOrder.minimum}
                    nextThreshold={demoNextTier?.minimumQuantity ?? null}
                    nextPrice={demoNextPrice}
                    unit={demoOrder.unit}
                  />
                  <div className="mt-5 grid grid-cols-3 gap-2">
                    {demoTiers.map(tier => (
                      <div
                        key={tier.label}
                        className={`demo-tier ${demoActiveTier?.minimumQuantity === tier.minimumQuantity ? "demo-tier-active" : ""}`}
                      >
                        <div className="text-xs font-bold text-[#77738C]">{tier.label}</div>
                        <div className="mt-1 text-lg font-black text-[#242238]">π {formatPi(tierPrice(tier))}</div>
                        <div className="text-[11px] text-[#77738C]">from {tier.minimumQuantity}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="how-it-works" className="section-block">
          <div className="container">
            <Reveal>
              <SectionHeading eyebrow="How it works" title="A simple order story, from first quantity to pickup." />
            </Reveal>
            <div className="steps-grid">
              {steps.map(([number, title, body], index) => (
                <Reveal key={number} delay={index * 0.05}>
                  <div className="step-card">
                    <div className="step-number">{number}</div>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="section-block section-soft">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="Features"
                title="Soft surfaces. Serious coordination."
                body="The UI is friendly because group buying should feel communal. The state language is precise because money and pickup plans deserve clarity."
              />
            </Reveal>
            <div className="features-grid">
              <Reveal>
                <FeatureCard
                  tint="lavender"
                  icon={<Package size={20} />}
                  title="Threshold pricing"
                  body="Make the next better price visible and show exactly how many units the group needs to unlock it."
                />
              </Reveal>
              <Reveal delay={0.05}>
                <FeatureCard
                  tint="mint"
                  icon={<Users size={20} />}
                  title="Member commitments"
                  body="Let each person choose a quantity, see their place in the group, and avoid duplicate or hidden commitments."
                />
              </Reveal>
              <Reveal delay={0.1}>
                <FeatureCard
                  tint="coral"
                  icon={<CreditCard size={20} />}
                  title="Honest Pi states"
                  body="Submitted, verified, pending, and needs review are different states. GroupCart never blurs the line."
                />
              </Reveal>
              <Reveal delay={0.15}>
                <FeatureCard
                  tint="lavender"
                  icon={<ShieldCheck size={20} />}
                  title="Pickup clarity"
                  body="Keep location, window, and readiness in the same order story so the final handoff is easy to follow."
                />
              </Reveal>
            </div>
          </div>
        </section>

        <section id="use-cases" className="section-block">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="Use cases"
                title="Built for one real circle at a time."
                body="GroupCart is intentionally narrow. It works best when the community already shares a supplier, a product, and a pickup point."
              />
            </Reveal>
            <div className="use-cases-grid">
              {useCases.map((item, index) => (
                <Reveal key={item.title} delay={index * 0.05}>
                  <div className="use-case-card">
                    <div className="feature-icon">{item.icon}</div>
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="trust" className="section-block section-soft">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="Security and trust"
                title="Payment truth over payment hype."
                body="GroupCart is designed to be honest about what it can and cannot verify. Those boundaries are part of the product."
              />
            </Reveal>
            <div className="trust-grid">
              {trustPoints.map((point, index) => (
                <Reveal key={point.title} delay={index * 0.05}>
                  <div className="trust-card">
                    <div className="trust-icon">{point.icon}</div>
                    <h3>{point.title}</h3>
                    <p>{point.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.1}>
              <TrustNote />
            </Reveal>
          </div>
        </section>

        <section id="architecture" className="section-block section-ink">
          <div className="container architecture-grid">
            <Reveal>
              <div>
                <div className="eyebrow eyebrow-light">Architecture</div>
                <h2 className="display-md mt-3 text-white">A small, honest stack for a real pilot.</h2>
                <p className="mt-4 max-w-lg text-[15px] leading-7 text-white/65">
                  The browser owns the experience. tRPC keeps the client and server typed. Drizzle persists the order
                  state. Pi sits at the payment boundary, never as an invisible custody layer.
                </p>
                <div className="mt-7 flex flex-wrap gap-2">
                  <span className="dark-chip">
                    <Code2 size={14} /> React + tRPC
                  </span>
                  <span className="dark-chip">
                    <Database size={14} /> Drizzle + MySQL
                  </span>
                  <span className="dark-chip">
                    <LockKeyhole size={14} /> Non-custodial by design
                  </span>
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.05}>
              <div className="architecture-stack">
                <div className="arch-layer arch-browser">
                  <span>01</span>
                  <strong>Pi Browser</strong>
                  <small>Mobile-first web app</small>
                </div>
                <div className="arch-arrow">↓</div>
                <div className="arch-layer arch-api">
                  <span>02</span>
                  <strong>Typed application API</strong>
                  <small>Order, member, and payment states</small>
                </div>
                <div className="arch-arrow">↓</div>
                <div className="arch-layer arch-db">
                  <span>03</span>
                  <strong>Managed database</strong>
                  <small>Communities, commitments, events</small>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="documentation" className="section-block">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="Documentation"
                title="Everything needed to build the pilot without guessing."
                action={
                  <Link href="/overview" className="outline-button shrink-0">
                    <FileText size={15} /> Open documentation
                  </Link>
                }
              />
            </Reveal>
            <div className="docs-grid">
              <Reveal>
                <div className="doc-panel">
                  <div className="eyebrow">Getting started</div>
                  <h3>Run the product locally.</h3>
                  <p>
                    Clone the project, install dependencies, configure the database and Pi environment, then open the
                    seeded order flow.
                  </p>
                  <CopyCode>pnpm install</CopyCode>
                  <CopyCode>pnpm dev</CopyCode>
                  <CopyCode>pnpm check</CopyCode>
                  <CopyCode>pnpm build</CopyCode>
                </div>
              </Reveal>
              <Reveal delay={0.05}>
                <div className="doc-panel">
                  <div className="eyebrow">API reference</div>
                  <h3>Typed by default.</h3>
                  <p>
                    Procedures keep order reads, joins, lifecycle actions, organizer review, and payment records
                    explicit and reviewable.
                  </p>
                  <div className="api-list">
                    <div>
                      <code>order.active</code>
                      <span>QUERY · current community order with viewer role</span>
                    </div>
                    <div>
                      <code>order.byId</code>
                      <span>QUERY · public order data plus the viewer's own membership</span>
                    </div>
                    <div>
                      <code>order.create</code>
                      <span>MUTATION · organizer-only draft order with price tiers</span>
                    </div>
                    <div>
                      <code>order.join</code>
                      <span>MUTATION · commit or update a quantity</span>
                    </div>
                    <div>
                      <code>order.submitPayment</code>
                      <span>MUTATION · record an unverified payment reference</span>
                    </div>
                    <div>
                      <code>order.verifyPayment</code>
                      <span>MUTATION · organizer-only manual review</span>
                    </div>
                    <div>
                      <code>order.listMembers</code>
                      <span>QUERY · organizer-only participant ledger</span>
                    </div>
                    <div>
                      <code>order.updateStatus</code>
                      <span>MUTATION · validated lifecycle transition</span>
                    </div>
                    <div>
                      <code>POST /api/pi/verify</code>
                      <span>REST · verify a Pi access token with GET /v2/me</span>
                    </div>
                    <div>
                      <code>POST /api/pi/payments/approve</code>
                      <span>REST · validate metadata, membership, and approve a Pi payment</span>
                    </div>
                    <div>
                      <code>POST /api/pi/payments/complete</code>
                      <span>REST · complete with the real txid and persist verified status</span>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="faq" className="section-block section-soft">
          <div className="container narrow">
            <Reveal>
              <SectionHeading eyebrow="FAQ" title="Clear answers for a careful first pilot." />
            </Reveal>
            <Reveal delay={0.05}>
              <div className="faq-stack">
                <FAQItem
                  question="Does GroupCart hold Pi or provide escrow?"
                  answer="No. The first release is non-custodial. The app records and displays payment states and does not claim to hold funds or guarantee refunds."
                />
                <FAQItem
                  question="Why start with one community?"
                  answer="Because a group-buying product is only useful when people already share a supplier, product, and pickup context. A real pilot is more valuable than a global marketplace with no liquidity."
                />
                <FAQItem
                  question="What does submitted payment mean?"
                  answer="It means the payment reference or supported payment action has been recorded. It is not the same as verified. The UI keeps those states separate until Pi confirms the blockchain transaction or the organizer reviews the record."
                />
                <FAQItem
                  question="Do I need Pi Browser to explore the app?"
                  answer="You can open the dashboard and order workspace in any browser to see a clearly labelled demo preview. Signing in, saving commitments, and Pi payments require Pi Browser or the Pi Sandbox."
                />
                <FAQItem
                  question="Can the app support delivery later?"
                  answer="Possibly, but delivery introduces logistics, disputes, and additional trust work. The first release stays pickup-based so the order state remains honest."
                />
              </div>
            </Reveal>
          </div>
        </section>

        <section className="section-block cta-section">
          <div className="container">
            <Reveal>
              <div className="cta-card">
                <div>
                  <div className="eyebrow">Start with one order</div>
                  <h2 className="display-md mt-2">Make the next purchase easier for your circle.</h2>
                  <p className="mt-3 max-w-xl text-[15px] leading-7 text-[#77738C]">
                    Explore the seeded Lagos Makers Circle demo, then turn the same flow into a real pilot with one
                    organizer and one supplier.
                  </p>
                </div>
                <button className="primary-button shrink-0" onClick={() => navigate("/app")}>
                  Open GroupCart <ArrowRight size={17} />
                </button>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <footer className="public-footer">
        <div className="container flex flex-col justify-between gap-4 py-8 sm:flex-row sm:items-center">
          <Link href="/" aria-label="GroupCart home">
            <BrandMarkLite />
          </Link>
          <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-[#77738C]">
            <Link href="/overview">Overview</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/app">Open app</Link>
            <Link href="/app/settings">Settings</Link>
            <span>GroupCart · Buy together. Know where it stands.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function BrandMarkLite() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <span className="text-[17px] font-black tracking-[-0.05em] text-[#242238]">GroupCart</span>
    </div>
  );
}
