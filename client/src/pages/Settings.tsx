import { ArrowLeft, CreditCard, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { AppNav, MobileTabs, PiSignInButton, StatusPill } from "@/components/groupcart";
import { useAuth } from "@/_core/hooks/useAuth";

export default function Settings() {
  const [, navigate] = useLocation();
  const { user, loading, logout } = useAuth();
  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Signed out");
      navigate("/");
    } catch (error) {
      toast.error("Sign out failed", {
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  return (
    <div className="app-shell">
      <AppNav active="Settings" />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="mobile-app-header">
          <button className="icon-button" aria-label="Back to dashboard" onClick={() => navigate("/app")}>
            <ArrowLeft size={18} />
          </button>
          <div className="text-center">
            <div className="eyebrow">Account</div>
            <div className="text-sm font-black text-[#242238]">Settings</div>
          </div>
          <div className="w-9" />
        </header>

        <main className="container w-full max-w-4xl flex-1 pb-24 pt-5 sm:pt-8 lg:pb-10">
          <div className="mb-7">
            <div className="eyebrow">Profile and safety</div>
            <h1 className="display-md mt-2">Your GroupCart account</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#77738C]">
              GroupCart uses Pi Authentication only. Sign in with your Pi account inside Pi Browser; no email,
              password, or third-party login is used, and no wallet secrets are ever collected.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-5">
              <section className="clay-card p-5 sm:p-7">
                <div className="section-kicker">
                  <UserRound size={15} /> Profile
                </div>
                {loading ? (
                  <p className="mt-4 text-sm text-[#77738C]">Loading your session…</p>
                ) : user ? (
                  <div className="mt-5 space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="avatar-stack">
                        <div className="member-avatar bg-[#DDF6EA]">
                          {(user.name ?? "GC").slice(0, 2).toUpperCase()}
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black tracking-[-0.03em] text-[#242238]">
                          {user.name ?? "Pioneer"}
                        </div>
                        <div className="text-xs font-semibold text-[#77738C]">
                          {user.email ?? `Signed in with ${user.loginMethod ?? "session"}`}
                        </div>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="receipt-tab">
                        <div className="receipt-icon">
                          <ShieldCheck size={15} />
                        </div>
                        <div>
                          <div className="eyebrow">Role</div>
                          <div className="mt-0.5 text-sm font-bold capitalize text-[#242238]">{user.role}</div>
                        </div>
                      </div>
                      <div className="receipt-tab">
                        <div className="receipt-icon">
                          <CreditCard size={15} />
                        </div>
                        <div>
                          <div className="eyebrow">Login method</div>
                          <div className="mt-0.5 text-sm font-bold text-[#242238]">
                            {user.loginMethod === "pi" ? "Pi account" : user.loginMethod ?? "Pi account"}
                          </div>
                        </div>
                      </div>
                    </div>
                    <button className="outline-button" onClick={() => void handleLogout()}>
                      <LogOut size={15} /> Sign out
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status="not_started" />
                      <span className="text-sm text-[#77738C]">No active session in this browser.</span>
                    </div>
                    <p className="max-w-lg text-sm leading-6 text-[#77738C]">
                      Sign in with Pi inside Pi Browser to load your community, persist commitments, and manage orders.
                      Without a session, the app shows a clearly labelled demo preview.
                    </p>
                    <PiSignInButton />
                  </div>
                )}
              </section>

              <section className="clay-card p-5 sm:p-7">
                <div className="section-kicker">
                  <ShieldCheck size={15} /> Payment safety
                </div>
                <ul className="mt-5 space-y-3 text-sm leading-6 text-[#5D596F]">
                  <li className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B78E6]" />
                    GroupCart is non-custodial. It does not hold Pi, operate escrow, or guarantee refunds.
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B78E6]" />
                    Never share a wallet passphrase, private key, or recovery phrase with anyone, including this app.
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B78E6]" />
                    Submitted payment references stay Submitted until Pi verification or organizer review marks them
                    Verified.
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B78E6]" />
                    Pickup, supplier fulfillment, and product quality remain organizer-managed in this pilot.
                  </li>
                </ul>
              </section>
            </div>

            <aside className="space-y-5">
              <div className="clay-card clay-card-mint p-5">
                <div className="eyebrow text-[#4E765B]">Pilot community</div>
                <h3 className="mt-2 text-lg font-black tracking-[-0.03em] text-[#242238]">Lagos Makers Circle</h3>
                <p className="mt-2 text-xs leading-5 text-[#77738C]">
                  One existing community, one supplier, one non-perishable product, and one pickup location.
                </p>
              </div>
              <div className="clay-card p-5">
                <div className="eyebrow">Documentation</div>
                <h3 className="mt-2 text-lg font-black tracking-[-0.03em] text-[#242238]">How GroupCart works</h3>
                <p className="mt-2 text-xs leading-5 text-[#77738C]">
                  Read the product overview, architecture, API reference, and safety boundaries.
                </p>
                <button className="outline-button mt-4 w-full" onClick={() => navigate("/overview")}>
                  Open overview
                </button>
                <button className="outline-button mt-2 w-full" onClick={() => navigate("/privacy")}>
                  Privacy policy
                </button>
                <button className="outline-button mt-2 w-full" onClick={() => navigate("/terms")}>
                  Terms of service
                </button>
              </div>
            </aside>
          </div>
        </main>
        <MobileTabs active="Settings" />
      </div>
    </div>
  );
}
