import { ArrowLeft, Database, FileText, LockKeyhole, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { Link } from "wouter";
import { PublicNav } from "@/components/groupcart";

const sections = [
  {
    icon: <UserRound size={18} />,
    title: "Information we collect",
    body: "When you sign in with Pi, GroupCart receives your Pi UID and username from the official Pi Browser SDK and verifies the access token with Pi's GET /v2/me endpoint. We do not request your email address or phone number through Pi sign-in.",
  },
  {
    icon: <FileText size={18} />,
    title: "Order and payment data",
    body: "We store the community, order, product, supplier, quantity commitments, pickup terms, payment references, Pi payment IDs, transaction IDs, network, and timestamps needed to coordinate the group order and display honest payment states.",
  },
  {
    icon: <Database size={18} />,
    title: "Technical data",
    body: "Our hosting and database providers may process standard request logs such as IP address, browser type, and request timestamps for security, reliability, and debugging.",
  },
  {
    icon: <LockKeyhole size={18} />,
    title: "What we never collect",
    body: "GroupCart never asks for a wallet passphrase, private key, seed phrase, or secret recovery phrase. Do not share those with anyone, including this app. GroupCart does not custody Pi, operate escrow, or guarantee refunds.",
  },
  {
    icon: <ShieldCheck size={18} />,
    title: "How we use information",
    body: "We use data to run the shared order, show the participant ledger and payment states, verify Pi authentication and payments through the Pi Platform API, prevent abuse, and maintain service reliability. We do not sell personal data.",
  },
  {
    icon: <Trash2 size={18} />,
    title: "Storage, retention, and choices",
    body: "Order and membership records are stored in the pilot database while the community order is active and as needed for organizer reconciliation. Your Pi access token is kept in browser sessionStorage for the current session and is cleared when you sign out or close the session. You can request correction or deletion of your pilot records through your community organizer or the project issue tracker.",
  },
];

export default function Privacy() {
  return (
    <div className="public-site">
      <PublicNav />
      <main>
        <section className="overview-hero">
          <div className="container">
            <div className="soft-badge">
              <ShieldCheck size={14} /> Privacy policy
            </div>
            <h1 className="display-lg mt-6 max-w-4xl">Your data, plainly explained.</h1>
            <p className="hero-lede max-w-2xl">
              GroupCart is a non-custodial group-order coordination app for one community. This policy explains what the
              app collects, why it needs it, and what it never asks for.
            </p>
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-[#77738C]">
              Effective December 21, 2026
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="outline-button" onClick={() => window.history.back()}>
                <ArrowLeft size={15} /> Go back
              </button>
              <Link href="/terms" className="outline-button">
                Terms of service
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
            {sections.map(section => (
              <section className="doc-panel" key={section.title}>
                <div className="section-kicker">{section.icon}</div>
                <h2 className="mt-3 text-xl font-black tracking-[-0.03em] text-[#242238]">{section.title}</h2>
                <p className="mt-2 text-sm leading-7 text-[#77738C]">{section.body}</p>
              </section>
            ))}
          </div>

          <section className="doc-panel mt-5">
            <div className="section-kicker">
              <ShieldCheck size={15} /> Sharing and Pi Network
            </div>
            <h2 className="mt-3 text-xl font-black tracking-[-0.03em] text-[#242238]">Service providers and payments</h2>
            <p className="mt-2 text-sm leading-7 text-[#77738C]">
              GroupCart sends authentication and payment requests to the official Pi Platform API so Pi can verify your
              identity and transaction status. The app runs on third-party hosting and database infrastructure used to
              serve the pilot. Payment transactions occur on the Pi blockchain through Pi Wallet and the Pi Browser SDK;
              GroupCart records the resulting payment state and never holds your Pi.
            </p>
          </section>

          <section className="doc-panel mt-5">
            <div className="section-kicker">
              <FileText size={15} /> Contact and changes
            </div>
            <h2 className="mt-3 text-xl font-black tracking-[-0.03em] text-[#242238]">Questions or data requests</h2>
            <p className="mt-2 text-sm leading-7 text-[#77738C]">
              Contact the organizer of your pilot community or open an issue in the{" "}
              <a
                className="font-bold text-[#5F4BC2] underline"
                href="https://github.com/Abbagigo13/groupcart/issues"
                target="_blank"
                rel="noreferrer"
              >
                GroupCart repository
              </a>
              . We may update this policy as the pilot evolves; material changes will be reflected on this page with a new
              effective date.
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
            <Link href="/terms">Terms</Link>
            <Link href="/app">Open app</Link>
            <span>Buy together. Know where it stands.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
