import {
  ArrowRight,
  Check,
  Code2,
  Database,
  FileText,
  LockKeyhole,
  MapPin,
  Package,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import ParticleField from "@/components/ParticleField";
import { AnimatedNumber, Reveal } from "@/components/motion";
import { CopyCode, FAQItem, PublicNav, TrustNote } from "@/components/groupcart";

const toc = [
  { id: "overview", label: "Overview" },
  { id: "problem", label: "Problem" },
  { id: "how-it-works", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "architecture", label: "Architecture" },
  { id: "data-model", label: "Data model" },
  { id: "api", label: "API reference" },
  { id: "security", label: "Security and trust" },
  { id: "getting-started", label: "Getting started" },
  { id: "roadmap", label: "Roadmap" },
  { id: "faq", label: "FAQ" },
];

const workflow = [
  ["01", "Create the order", "The organizer enters one supplier, one non-perishable product, quantity thresholds, a deadline, and pickup terms. The order starts as a draft and is then opened to the circle."],
  ["02", "Members join", "Each member chooses a quantity. Joining again updates the same membership row instead of creating duplicates, and the committed total recalculates."],
  ["03", "Thresholds move", "The active price tier is the highest threshold whose minimum quantity is less than or equal to the committed quantity. The next tier shows how many units remain."],
  ["04", "Payments stay precise", "Members either complete the official Pi payment flow or submit a transaction reference. A reference stays Submitted until Pi verification or organizer review marks it Verified."],
  ["05", "Organizer closes the loop", "The organizer reviews the participant ledger, moves the order through validated lifecycle states, and closes it after pickup."],
];

const features = [
  {
    icon: <Package size={18} />,
    title: "Threshold pricing",
    body: "Price tiers are stored per order and selected by committed quantity. The UI shows the active tier and the next unlock.",
  },
  {
    icon: <Users size={18} />,
    title: "Idempotent commitments",
    body: "A member has at most one membership row per order. Repeat joins update the quantity and write a timeline event.",
  },
  {
    icon: <ShieldCheck size={18} />,
    title: "Honest payment states",
    body: "not_started, pending, submitted, verified, and needs_review are distinct states enforced on the server and shown with text plus icons.",
  },
  {
    icon: <MapPin size={18} />,
    title: "Pickup-first coordination",
    body: "Pickup location, window, and order deadline live on the shared order record so everyone sees the same plan.",
  },
  {
    icon: <Database size={18} />,
    title: "Persistent audit trail",
    body: "Order events record openings, joins, payment submissions, verifications, and lifecycle changes with timestamps.",
  },
  {
    icon: <LockKeyhole size={18} />,
    title: "Role-aware server checks",
    body: "Organizer-only actions are enforced in tRPC procedures. Non-organizers only receive public order data plus their own membership.",
  },
];

const apiRows = [
  { method: "QUERY", name: "order.active", auth: "Pi session", description: "Latest non-closed order for the current community, with tiers, members, events, and viewer role." },
  { method: "QUERY", name: "order.byId", auth: "Pi session", description: "Order bundle. Organizers see the full ledger; other users see public order data plus their own membership." },
  { method: "QUERY", name: "order.listMembers", auth: "Pi organizer", description: "Participant ledger with names, quantities, payment states, and references. No emails or private profile fields." },
  { method: "MUTATION", name: "order.create", auth: "Pi organizer", description: "Create a draft order with validated price tiers for a community the caller organizes." },
  { method: "MUTATION", name: "order.join", auth: "Pi session", description: "Commit or update a quantity on an open order before the deadline. Rejects closed orders and expired deadlines." },
  { method: "MUTATION", name: "order.submitPayment", auth: "Pi member", description: "Record an unverified payment reference. Refuses closed orders and never downgrades a verified payment." },
  { method: "MUTATION", name: "order.verifyPayment", auth: "Pi organizer", description: "Manually verify a submitted payment record and update the member state and timeline." },
  { method: "MUTATION", name: "order.updateStatus", auth: "Pi organizer", description: "Move the order through validated lifecycle transitions and record an order event." },
  { method: "REST", name: "POST /api/pi/verify", auth: "Pi Bearer", description: "Verify a Pi access token with GET /v2/me and upsert the Pi user mapping." },
  { method: "REST", name: "POST /api/pi/payments/approve", auth: "Pi Bearer", description: "Validate payment ownership, metadata order ID, membership, and order state before approving with the server API key." },
  { method: "REST", name: "POST /api/pi/payments/complete", auth: "Pi Bearer / recovery", description: "Complete the Pi payment with the real txid, verify transaction status, and persist verified payment and member status." },
];

const roadmap = [
  { status: "Shipped", title: "Pilot foundation, persistence, and Pi Testnet boundary", body: "Typed schema, migrations, seeded pilot community, organizer/member procedures, Pi auth and payment approval/completion with persisted verification." },
  { status: "Shipped", title: "Judge-ready dashboard and documentation", body: "Persisted dashboard and order workspace, organizer ledger and lifecycle controls, live particle landing and overview pages, honest demo previews." },
  { status: "Next", title: "Pi Browser end-to-end verification", body: "Open in Pi Testnet/Sandbox, authenticate, join the seeded order, and complete one Test-Pi payment end to end on a registered domain." },
  { status: "Next", title: "Invite links and community membership", body: "Replace per-user pilot communities with explicit invite links and community membership roles." },
  { status: "Later", title: "Organizer review queue and notifications", body: "Surface needs_review payments and deadline reminders without turning GroupCart into a chat app." },
  { status: "Later", title: "Ledger export and multi-order communities", body: "Export the participant ledger for reconciliation and let one community run more than one active order." },
];

export default function Overview() {
  const [, navigate] = useLocation();

  return (
    <div className="public-site">
      <PublicNav />
      <main>
        <section className="overview-hero">
          <ParticleField className="hero-particles" />
          <div className="container">
            <div className="soft-badge">
              <FileText size={14} /> Documentation overview
            </div>
            <h1 className="display-lg mt-6 max-w-4xl">
              One shared order for <span className="text-[#5F4BC2]">one real community.</span>
            </h1>
            <p className="hero-lede max-w-2xl">
              GroupCart is a mobile-first Pi Browser web app that replaces chat threads, payment screenshots, and
              spreadsheet reconciliation with one clear group order. This page documents the product, architecture,
              API surface, safety boundaries, and roadmap.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="primary-button" onClick={() => navigate("/app")}>
                Open the live demo <ArrowRight size={17} />
              </button>
              <Link href="/" className="outline-button">
                Back to landing page
              </Link>
            </div>
            <div className="hero-stats overview-stats">
              <div>
                <AnimatedNumber className="hero-stat-value" value={1} />
                <span>community, supplier, product</span>
              </div>
              <div>
                <AnimatedNumber className="hero-stat-value" value={7} />
                <span>persistent tables</span>
              </div>
              <div>
                <AnimatedNumber className="hero-stat-value" value={11} />
                <span>typed tRPC procedures</span>
              </div>
              <div>
                <AnimatedNumber className="hero-stat-value" value={3} />
                <span>Pi REST integration routes</span>
              </div>
            </div>
          </div>
        </section>

        <div className="container overview-layout">
          <aside className="overview-toc" aria-label="On this page">
            <div className="eyebrow">On this page</div>
            <nav>
              {toc.map(item => (
                <a href={`#${item.id}`} key={item.id}>
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="overview-toc-card">
              <Sparkles size={15} />
              <span>Non-custodial pilot. GroupCart records payment states; it does not hold Pi or provide escrow.</span>
            </div>
          </aside>

          <div className="overview-content">
            <section id="overview" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">Overview</div>
                <h2 className="display-md mt-2">What GroupCart is</h2>
                <p className="overview-lede">
                  An organizer creates one group order for one known supplier and one non-perishable product. Community
                  members join with a committed quantity, see threshold progress and the current price tier, and submit
                  or verify a Pi payment where the supported environment allows it. The organizer manages the
                  participant ledger, payment states, pickup terms, and the order lifecycle from open to closed.
                </p>
                <div className="overview-grid-2">
                  <div className="doc-panel">
                    <div className="section-kicker">
                      <Users size={15} /> Who it serves
                    </div>
                    <p className="mt-3">
                      Community organizers who coordinate bulk purchases through WhatsApp, Telegram, spreadsheets, or
                      handwritten lists â€” and members who want to know how many people joined, what price they will
                      pay, whether payment was recorded, and where to collect the order.
                    </p>
                  </div>
                  <div className="doc-panel">
                    <div className="section-kicker">
                      <Package size={15} /> Pilot scope
                    </div>
                    <p className="mt-3">
                      One reachable community of roughly 20â€“100 people, one trusted organizer, one supplier, one
                      non-perishable product, and one pickup location. GroupCart is not a marketplace, delivery
                      service, escrow wallet, or broad dispute system.
                    </p>
                  </div>
                </div>
              </Reveal>
            </section>

            <section id="problem" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">Problem</div>
                <h2 className="display-md mt-2">Fragmented coordination hides the truth</h2>
                <p className="overview-lede">
                  Group purchases break down in the gaps between messages. Members ask for the latest price, send
                  payment screenshots, change quantities, and miss pickup instructions. Organizers manually add
                  quantities, calculate thresholds, chase unpaid members, and reconcile the final order.
                </p>
                <div className="problem-grid mt-6">
                  <div className="problem-card problem-before">
                    <div className="eyebrow">Current workaround</div>
                    <h3>Chat threads plus a manual ledger.</h3>
                    <p>
                      Quantity totals drift, payment references get lost, and nobody can tell whether a payment was
                      merely mentioned or actually verified.
                    </p>
                  </div>
                  <div className="problem-card problem-after">
                    <div className="eyebrow">GroupCart outcome</div>
                    <h3>One shared order record with explicit states.</h3>
                    <p>
                      Everyone reads the same quantity, tier, payment state, deadline, and pickup plan. The organizer
                      keeps control without becoming the spreadsheet.
                    </p>
                  </div>
                </div>
              </Reveal>
            </section>

            <section id="how-it-works" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">How it works</div>
                <h2 className="display-md mt-2">The order story from first quantity to pickup</h2>
                <div className="overview-steps">
                  {workflow.map(([number, title, body]) => (
                    <div className="overview-step" key={number}>
                      <div className="step-number">{number}</div>
                      <div>
                        <h3>{title}</h3>
                        <p>{body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Reveal>
            </section>

            <section id="features" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">Features</div>
                <h2 className="display-md mt-2">Coordination features that support the core value</h2>
                <div className="overview-grid-2 mt-6">
                  {features.map(feature => (
                    <div className="doc-panel" key={feature.title}>
                      <div className="section-kicker">{feature.icon}</div>
                      <h3 className="mt-3 text-lg font-black">{feature.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-[#77738C]">{feature.body}</p>
                    </div>
                  ))}
                </div>
              </Reveal>
            </section>

            <section id="architecture" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">Architecture</div>
                <h2 className="display-md mt-2">A small, typed stack with a clear payment boundary</h2>
                <p className="overview-lede">
                  React owns the experience, Express hosts the API, tRPC keeps contracts typed, Drizzle maps the
                  MySQL-compatible database, and Pi integration lives behind server-side modules.
                </p>
                <div className="architecture-diagram">
                  <div className="arch-layer arch-browser">
                    <span>01</span>
                    <strong>Pi Browser / Mobile Web</strong>
                    <small>React + Wouter + Tailwind + Radix + Framer Motion</small>
                  </div>
                  <div className="arch-arrow">â†“</div>
                  <div className="arch-layer arch-api">
                    <span>02</span>
                    <strong>Express + tRPC routers</strong>
                    <small>Zod validation, authorization, lifecycle checks, Pi routes</small>
                  </div>
                  <div className="arch-arrow">â†“</div>
                  <div className="arch-layer arch-db">
                    <span>03</span>
                    <strong>Drizzle ORM â†’ Managed MySQL</strong>
                    <small>Communities, orders, tiers, members, payments, events</small>
                  </div>
                  <div className="arch-arrow">â†“</div>
                  <div className="arch-layer arch-pi">
                    <span>04</span>
                    <strong>Pi Platform API boundary</strong>
                    <small>/me, /payments/:id, approve, complete â€” server-only API key</small>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="dark-chip">
                    <Code2 size={14} /> React 19 + tRPC v11
                  </span>
                  <span className="dark-chip">
                    <Database size={14} /> Drizzle + MySQL
                  </span>
                  <span className="dark-chip">
                    <ShieldCheck size={14} /> Vitest
                  </span>
                  <span className="dark-chip">
                    <LockKeyhole size={14} /> Non-custodial
                  </span>
                </div>
              </Reveal>
            </section>

            <section id="data-model" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">Data model</div>
                <h2 className="display-md mt-2">Seven tables, one audit-friendly order record</h2>
                <div className="overview-table-wrap">
                  <table className="api-table">
                    <thead>
                      <tr>
                        <th>Table</th>
                        <th>Purpose</th>
                        <th>Key invariants</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><code>users</code></td>
                        <td>Platform and Pi identities</td>
                        <td>Unique openId; Pi users map to pi:&lt;uid&gt;</td>
                      </tr>
                      <tr>
                        <td><code>communities</code></td>
                        <td>Existing group and organizer</td>
                        <td>Unique slug; one organizer user</td>
                      </tr>
                      <tr>
                        <td><code>orders</code></td>
                        <td>Shared group order</td>
                        <td>Lifecycle status, quantities, deadline, pickup terms</td>
                      </tr>
                      <tr>
                        <td><code>priceTiers</code></td>
                        <td>Threshold pricing</td>
                        <td>Ordered by minimum quantity; highest reached tier wins</td>
                      </tr>
                      <tr>
                        <td><code>orderMembers</code></td>
                        <td>One commitment per user per order</td>
                        <td>Explicit payment status; repeat joins update quantity</td>
                      </tr>
                      <tr>
                        <td><code>paymentRecords</code></td>
                        <td>Payment audit trail</td>
                        <td>Pi payment ID, txid, status, timestamps; not a wallet</td>
                      </tr>
                      <tr>
                        <td><code>orderEvents</code></td>
                        <td>Readable timeline</td>
                        <td>Joined, payment, verification, and status events</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </Reveal>
            </section>

            <section id="api" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">API reference</div>
                <h2 className="display-md mt-2">Typed procedures plus three Pi integration routes</h2>
                <p className="overview-lede">
                  All tRPC procedures validate inputs with Zod and enforce authorization server-side. Payment states
                  remain explicit in responses so the UI never infers verification from a submitted reference.
                </p>
                <div className="overview-table-wrap">
                  <table className="api-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Name</th>
                        <th>Auth</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {apiRows.map(row => (
                        <tr key={row.name}>
                          <td><span className="api-method">{row.method}</span></td>
                          <td><code>{row.name}</code></td>
                          <td>{row.auth}</td>
                          <td>{row.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Reveal>
            </section>

            <section id="security" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">Security and trust</div>
                <h2 className="display-md mt-2">What GroupCart verifies â€” and what it does not</h2>
                <div className="overview-grid-2 mt-6">
                  <div className="doc-panel">
                    <div className="section-kicker">
                      <Check size={15} /> What is enforced
                    </div>
                    <ul className="overview-list">
                      <li>Organizer-only create, lifecycle, ledger, and manual verification procedures.</li>
                      <li>Non-organizers receive public order data and only their own membership and payment rows.</li>
                      <li>Pi access tokens are verified with GET /v2/me before a user is treated as authenticated.</li>
                      <li>Pi payments are approved only after validating payment ownership, metadata order ID, membership, and order state.</li>
                      <li>Verified status is persisted only after Pi confirms developer completion and transaction verification.</li>
                      <li>PI_NETWORK_API_KEY stays server-side and is never exposed as a VITE_ variable.</li>
                    </ul>
                  </div>
                  <div className="doc-panel">
                    <div className="section-kicker">
                      <ShieldCheck size={15} /> What is not claimed
                    </div>
                    <ul className="overview-list">
                      <li>GroupCart does not hold Pi, custody funds, or operate escrow.</li>
                      <li>It does not ask for or accept wallet passphrases, private keys, or seed phrases.</li>
                      <li>It does not guarantee refunds or resolve supplier disputes.</li>
                      <li>It does not verify physical fulfillment or handoff at pickup.</li>
                      <li>A pasted transaction reference is never auto-verified; it remains submitted until verified.</li>
                    </ul>
                  </div>
                </div>
                <TrustNote />
              </Reveal>
            </section>

            <section id="getting-started" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">Getting started</div>
                <h2 className="display-md mt-2">Run the pilot locally</h2>
                <div className="overview-grid-2 mt-6">
                  <div className="doc-panel">
                    <h3>Install and run</h3>
                    <p>Requires Node.js and pnpm. The dev server listens on port 3000 by default.</p>
                    <CopyCode>pnpm install</CopyCode>
                    <CopyCode>pnpm dev</CopyCode>
                    <CopyCode>pnpm check</CopyCode>
                    <CopyCode>pnpm test</CopyCode>
                    <CopyCode>pnpm build</CopyCode>
                  </div>
                  <div className="doc-panel">
                    <h3>Environment</h3>
                    <p>Keep Pi secrets server-side and align the browser and server network flags.</p>
                    <CopyCode>DATABASE_URL=mysql://user:pass@host/db</CopyCode>
                    <CopyCode>PI_NETWORK_API_KEY=server-api-key</CopyCode>
                    <CopyCode>PI_SANDBOX=false</CopyCode>
                    <CopyCode>PI_API_BASE=https://api.minepi.com/v2</CopyCode>
                    <CopyCode>VITE_PI_SANDBOX=false</CopyCode>
                  </div>
                </div>
              </Reveal>
            </section>

            <section id="roadmap" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">Roadmap</div>
                <h2 className="display-md mt-2">What is shipped and what comes next</h2>
                <div className="roadmap-list">
                  {roadmap.map(item => (
                    <div className="roadmap-item" key={item.title}>
                      <span className={`roadmap-status roadmap-${item.status.toLowerCase()}`}>{item.status}</span>
                      <div>
                        <h3>{item.title}</h3>
                        <p>{item.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Reveal>
            </section>

            <section id="faq" className="overview-section">
              <Reveal>
                <div className="eyebrow text-[#8B78E6]">FAQ</div>
                <h2 className="display-md mt-2">Common questions</h2>
                <div className="faq-stack mt-5">
                  <FAQItem
                    question="What happens if I open /app without signing in?"
                    answer="You see a clearly labelled demo preview built from the seeded pilot order. Joining, paying, and organizer controls explain that signing in with Pi is required to persist changes."
                  />
                  <FAQItem
                    question="How is the current price calculated?"
                    answer="Price tiers are sorted by minimum quantity. The active tier is the highest tier whose minimum quantity is less than or equal to the committed quantity. The next tier is the lowest threshold above the committed quantity."
                  />
                  <FAQItem
                    question="Can an organizer mark a submitted reference verified?"
                    answer="Yes. Manual review is an explicit organizer action in the order workspace. It updates the member status, the payment record, and the order timeline, and is separate from Pi's on-chain verification."
                  />
                  <FAQItem
                    question="What happens when Pi confirms a payment?"
                    answer="The completion route calls Pi with the real payment ID and txid, confirms developer completion and transaction verification, then persists the verified status on both the payment record and the member record."
                  />
                  <FAQItem
                    question="Is there a deployed demo link?"
                    answer="Run pnpm dev locally for the full demo, or deploy with the included Dockerfile. Pi payments require opening the deployed HTTPS app inside Pi Browser or the Pi Sandbox with a registered domain."
                  />
                </div>
              </Reveal>
            </section>

            <Reveal>
              <div className="cta-card mt-10">
                <div>
                  <div className="eyebrow">Try the flow</div>
                  <h2 className="display-md mt-2">See the shared order in action.</h2>
                  <p className="mt-3 max-w-xl text-[15px] leading-7 text-[#77738C]">
                    Open the dashboard to inspect the seeded community order, threshold ribbon, participant ledger, and
                    payment states.
                  </p>
                </div>
                <button className="primary-button shrink-0" onClick={() => navigate("/app")}>
                  Open GroupCart <ArrowRight size={17} />
                </button>
              </div>
            </Reveal>
          </div>
        </div>
      </main>
      <footer className="public-footer">
        <div className="container flex flex-col justify-between gap-4 py-8 sm:flex-row sm:items-center">
          <span className="text-[17px] font-black tracking-[-0.05em] text-[#242238]">GroupCart</span>
          <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-[#77738C]">
            <Link href="/">Landing page</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/app">Open app</Link>
            <Link href="/app/settings">Settings</Link>
            <span>Buy together. Know where it stands.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
