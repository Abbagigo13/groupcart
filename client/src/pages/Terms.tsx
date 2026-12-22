import { ArrowLeft, Check, CreditCard, FileText, MapPin, ShieldCheck, Users } from "lucide-react";
import { Link } from "wouter";
import { PublicNav } from "@/components/groupcart";

const terms = [
  {
    icon: <Users size={18} />,
    title: "What GroupCart is",
    body: "GroupCart is a group-order coordination tool for one existing community, one supplier, one non-perishable product, and one pickup location. It helps an organizer and members share a single order record, threshold pricing, commitments, payment states, and pickup terms. It is not a marketplace, delivery service, escrow wallet, or dispute-resolution platform.",
  },
  {
    icon: <ShieldCheck size={18} />,
    title: "Pi account and access",
    body: "GroupCart uses Pi Authentication inside Pi Browser. You are responsible for activity under your Pi account and for keeping your Pi Wallet credentials private. GroupCart will never ask for a passphrase, private key, seed phrase, or recovery phrase.",
  },
  {
    icon: <CreditCard size={18} />,
    title: "Payments are non-custodial",
    body: "GroupCart does not hold Pi, operate escrow, or guarantee refunds. Payments are made through Pi Browser and recorded on the Pi blockchain. GroupCart records payment states and distinguishes submitted references from verified transactions. A payment is not verified merely because a user pasted a transaction reference.",
  },
  {
    icon: <MapPin size={18} />,
    title: "Organizer-managed fulfillment",
    body: "Suppliers, product quality, pickup, handoff, refunds, and disputes are managed by the community organizer. GroupCart displays the pickup plan and readiness state but does not verify physical fulfillment.",
  },
  {
    icon: <FileText size={18} />,
    title: "Acceptable use",
    body: "Use GroupCart only for lawful community group orders. Do not attempt to access another user's account or records, submit false payment references, interfere with the service, or use the app to mislead or defraud other participants.",
  },
  {
    icon: <Check size={18} />,
    title: "Service availability and changes",
    body: "The pilot is provided as-is for community coordination and may change, pause, or be discontinued. GroupCart may update these terms as the pilot evolves; material changes will be reflected on this page with a new effective date.",
  },
];

export default function Terms() {
  return (
    <div className="public-site">
      <PublicNav />
      <main>
        <section className="overview-hero">
          <div className="container">
            <div className="soft-badge">
              <FileText size={14} /> Terms of service
            </div>
            <h1 className="display-lg mt-6 max-w-4xl">Clear rules for a shared order.</h1>
            <p className="hero-lede max-w-2xl">
              These terms describe how GroupCart works, what the organizer and members are responsible for, and the
              boundaries of this non-custodial pilot.
            </p>
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-[#77738C]">
              Effective December 21, 2026
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="outline-button" onClick={() => window.history.back()}>
                <ArrowLeft size={15} /> Go back
              </button>
              <Link href="/privacy" className="outline-button">
                Privacy policy
              </Link>
              <Link href="/" className="outline-button">
                Landing page
              </Link>
              <Link href="/app" className="primary-button">
                Open app
              </Link>
            </div>
          </div>
        </section>

        <div className="container narrow py-14">
          <div className="privacy-grid">
            {terms.map(term => (
              <section className="doc-panel" key={term.title}>
                <div className="section-kicker">{term.icon}</div>
                <h2 className="mt-3 text-xl font-black tracking-[-0.03em] text-[#242238]">{term.title}</h2>
                <p className="mt-2 text-sm leading-7 text-[#77738C]">{term.body}</p>
              </section>
            ))}
          </div>

          <section className="doc-panel mt-5">
            <div className="section-kicker">
              <ShieldCheck size={15} /> Disclaimers and contact
            </div>
            <h2 className="mt-3 text-xl font-black tracking-[-0.03em] text-[#242238]">Provided as-is</h2>
            <p className="mt-2 text-sm leading-7 text-[#77738C]">
              GroupCart is provided “as is” without warranties of any kind. To the maximum extent permitted by law, the
              project and its contributors are not liable for indirect, incidental, or consequential damages arising from
              use of the pilot, supplier fulfillment, or Pi transactions. These terms do not limit rights that cannot be
              limited by law.
            </p>
            <p className="mt-4 text-sm leading-7 text-[#77738C]">
              Questions about these terms can be sent to the organizer of your pilot community or raised in the{" "}
              <a
                className="font-bold text-[#5F4BC2] underline"
                href="https://github.com/Abbagigo13/groupcart/issues"
                target="_blank"
                rel="noreferrer"
              >
                GroupCart repository
              </a>
              . See also our <Link href="/privacy" className="font-bold text-[#5F4BC2] underline">Privacy Policy</Link>.
            </p>
            <p className="mt-4 text-xs leading-6 text-[#9A96A7]">
              GroupCart is an independent community app. Pi, Pi Network, Pi Browser, and Pi Wallet are trademarks of Pi
              Network; GroupCart is not endorsed by or affiliated with Pi Network.
            </p>
          </section>
        </div>
      </main>
      <footer className="public-footer">
        <div className="container flex flex-col justify-between gap-4 py-8 sm:flex-row sm:items-center">
          <span className="text-[17px] font-black tracking-[-0.05em] text-[#242238]">GroupCart</span>
          <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-[#77738C]">
            <Link href="/">Landing</Link>
            <Link href="/overview">Overview</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/app">Open app</Link>
            <span>Buy together. Know where it stands.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
