# GroupCart

**Buy together. Know where it stands.**

GroupCart is a mobile-first Pi Browser web app that helps one existing community coordinate one group purchase without messy chat threads, payment screenshots, or spreadsheet reconciliation.

- **Demo (local):** run `pnpm dev` and open `http://localhost:3000`
- **Documentation overview:** `/overview`
- **App dashboard:** `/app`

## Problem statement

Community group purchases are coordinated through fragmented messages. Members ask for the latest price, send payment screenshots, change quantities, and miss pickup instructions. Organizers manually add quantities, calculate thresholds, chase unpaid members, and reconcile the final order. The process is slow, opaque, and easy to get wrong.

## Solution

GroupCart gives the community one shared order record. Everyone sees the same product, supplier, deadline, quantity progress, price tier, pickup terms, and payment status. The organizer keeps operational control while the app makes the state visible and easy to update.

Pi is used as the native community payment rail where supported. GroupCart never asks for a passphrase and does not claim to hold funds or provide escrow. The interface clearly distinguishes payment **submitted** from payment **verified**.

The first release is intentionally narrow: one community, one supplier, one non-perishable product, one pickup location, organizer-managed fulfillment, and no delivery marketplace, platform-held escrow, broad dispute workflow, multi-vendor discovery, or claims of automated custody.

## Features

- **Shared order record** with supplier, product, unit, deadline, pickup location, pickup window, and lifecycle status.
- **Threshold pricing tiers** where the active price is the highest tier reached by the committed quantity, and the next tier shows how many units remain.
- **Idempotent member commitments** â€” joining again updates the same membership row and recalculates committed quantity.
- **Organizer participant ledger** with committed quantities, payment states, and transaction references.
- **Organizer lifecycle controls** with validated server-side transitions and timeline events.
- **Honest Pi payment states** â€” not started, pending, submitted, verified, and needs review are kept distinct.
- **Pi Authentication only** â€” no email/password or third-party login. The Pi access token stays in browser `sessionStorage`, is forwarded as a Bearer token, and is verified server-side with Pi `GET /v2/me`.
- **Official Pi Browser payment flow** with server-side token verification, approval, completion, and incomplete-payment recovery. Mainnet is the default network.
- **Manual payment-reference review** for organizer verification without pretending a pasted reference is on-chain verified.
- **Live landing and overview pages** with a flowing particle canvas, animated counters, scroll reveals, and an interactive threshold demonstration.
- **Clear demo preview** when no session or database is available; preview actions never claim to be saved.
- **Loading skeletons, empty states, recoverable error panels, and mobile-first navigation.**

## How it works

1. **Organizer creates an order.** One supplier, one non-perishable product, quantity thresholds, deadline, pickup location, and pickup window. The order starts as a draft and is opened to the community.
2. **Members join.** A member selects a quantity and commits. The server checks that the order is open and before its deadline, then updates the member row and order total inside a transaction.
3. **Thresholds move.** The active tier is selected from the stored price tiers; the threshold ribbon and next-price marker update.
4. **Payments are recorded precisely.** Members either complete the official Pi payment flow or submit a transaction reference. A reference stays submitted until Pi confirms the transaction or the organizer reviews the record.
5. **Organizer closes the loop.** The organizer moves the order through validated lifecycle states (`draft â†’ open â†’ threshold_met â†’ payment_window â†’ finalized â†’ ready_for_pickup â†’ closed`, with permitted reopen paths) and closes it after pickup.

## Architecture

```text
Pi Browser / Mobile Web
        |
        v
React 19 + Wouter + Tailwind 4 + Radix UI + Framer Motion
        |
        v
TanStack Query + tRPC v11 client
        |
        v
Express + tRPC routers + Zod validation + authorization
        |
        +--> Pi integration boundary (server-only API key)
        |      GET /v2/me, GET /payments/:id, approve, complete
        |
        v
Drizzle ORM -> MySQL-compatible managed database
```

- `client/src/pages` owns route-level composition: landing (`/`), documentation overview (`/overview`), privacy policy (`/privacy`), dashboard (`/app`), order workspace (`/app/order/:id`), create order (`/app/create`), settings (`/app/settings`).
- `client/src/components/groupcart.tsx` owns product-specific components; `client/src/components/ParticleField.tsx` and `client/src/components/motion.tsx` own the living background and motion primitives.
- `server/routers.ts` owns the typed tRPC surface and authorization checks.
- `server/db.ts` owns query helpers and transaction-oriented persistence.
- `server/pi.ts` owns the Pi Platform API boundary.
- `drizzle/schema.ts` owns the canonical schema; `drizzle/` holds additive migrations.
- `shared/groupcart.ts` owns shared pricing, lifecycle, and formatting helpers used by client and server.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Wouter, Tailwind CSS 4, Radix UI primitives, Framer Motion, Lucide icons |
| API | Express, tRPC v11, Zod, TanStack Query |
| Data | Drizzle ORM, MySQL-compatible managed database |
| Payments | Official Pi Browser SDK + Pi Platform API (Mainnet default; Testnet opt-in) |
| Tooling | Vite, TypeScript, tsx, esbuild, Vitest, Prettier, pnpm |
| Deployment | Included Dockerfile; `/api/health` health check |

## Installation

Requirements: Node.js 20+ and pnpm 10+.

```bash
pnpm install
cp .env.example .env
# edit .env with your database and Pi values
pnpm db:push      # generate + apply additive migrations after inspecting them
pnpm dev          # http://localhost:3000
```

Quality checks:

```bash
pnpm check        # TypeScript
pnpm test         # Vitest
pnpm build        # client + server production build
pnpm start        # run production build
```

The development server uses port `3000` by default and honors `PORT`.

## Environment variables

| Variable | Required | Side | Purpose |
|---|---|---|---|
| `DATABASE_URL` | For persistence | Server | MySQL-compatible connection string. Without it, the app shows a clearly labelled demo preview. |
| `PI_NETWORK_API_KEY` | For Pi integration | Server only | Pi Platform API key. Never expose as a `VITE_` variable. |
| `PI_SANDBOX` | Recommended | Server | Mainnet default (`false`). Set `true` only for a Testnet/Sandbox app. |
| `PI_API_BASE` | Optional | Server | Overrides the Pi Platform API base (default `https://api.minepi.com/v2`). |
| `VITE_PI_SANDBOX` | Recommended | Browser | Mainnet default (`false`). Must match `PI_SANDBOX`; set `true` only for Testnet/Sandbox builds. Baked in at build time. |
| `PORT` | Optional | Server | HTTP port (default `3000`). |
| `PI_VALIDATION_KEY` | For domain verification | Vercel build only | Pi Developer Portal domain validation key. The build writes `client/public/validation-key.txt`; never commit the key. |

## API documentation

### tRPC procedures

| Procedure | Auth | Behaviour |
|---|---|---|
| `auth.me` | Public | Returns the Pi-authenticated user or `null`. |
| `auth.logout` | Public | Stateless sign-out acknowledgement; the client clears its Pi token from `sessionStorage`. |
| `community.current` | Session | Returns (or creates) the pilot community for the organizer. |
| `order.active` | Session | Latest non-closed order for the community with tiers, members, events, and viewer role. |
| `order.byId` | Session | Order bundle. Organizers receive the full ledger; other users receive public order data plus only their own membership and payment rows. |
| `order.listMembers` | Organizer | Participant ledger with names, quantities, payment states, and references. No emails or private profile fields. |
| `order.create` | Organizer | Creates a draft order with validated tiers for the caller's community. Deadline must be in the future. |
| `order.join` | Session | Commits or updates a quantity on an open order before the deadline. Rejects closed orders and expired deadlines. |
| `order.submitPayment` | Member | Records an unverified payment reference. Refuses orders not accepting payments and never downgrades a verified payment. |
| `order.verifyPayment` | Organizer | Manually verifies a submitted payment record and updates the member state and timeline. |
| `order.updateStatus` | Organizer | Validates and applies a legal lifecycle transition, recording an order event. |

### Pi integration REST routes

| Route | Auth | Behaviour |
|---|---|---|
| `POST /api/pi/verify` | Pi Bearer token | Verifies the access token with `GET /v2/me` and upserts the Pi user mapping. |
| `POST /api/pi/payments/approve` | Pi Bearer token | Loads the payment from Pi, validates user ownership, metadata order ID, membership, and order state, stores the Pi payment ID, then approves with the server API key. |
| `POST /api/pi/payments/complete` | Pi Bearer token / incomplete-payment recovery | Requires an existing GroupCart approval record, completes the payment with the real `txid`, confirms developer completion and transaction verification, then persists `verified` on both the payment record and the member record. |
| `GET /api/pi/config` | Public | Returns only the browser-safe sandbox flag. |
| `GET /api/health` | Public | Health check. |

See [PI_INTEGRATION.md](PI_INTEGRATION.md) for the full payment lifecycle and official Pi documentation links.

## Integrations

- **Pi Network:** official Pi Browser SDK (`https://sdk.minepi.com/pi-sdk.js`) for `Pi.authenticate` and `Pi.createPayment`; server-side Pi Platform API for token verification, approval, and completion. Mainnet is the default; Testnet/Sandbox is opt-in and both flags must match. See [Pi Authentication](https://developers.minepi.com/docs/authenticate-user/Authentication), [Pi Payments](https://developers.minepi.com/docs/accept-payment/Payments), and [Pi Developer Payment Flow](https://developers.minepi.com/docs/accept-payment/DevPayFlow).
- **Database:** Drizzle ORM against a MySQL-compatible managed database. See [DATABASE.md](DATABASE.md).
- **Authentication:** Pi Authentication only. The Manus starter OAuth/session flow has been removed for Pi Mainnet listing compliance. See [SECURITY.md](SECURITY.md).

## Testing

```bash
pnpm test
```

Tests cover:

- Pure helpers for active/next price tier selection, progress, formatting, and lifecycle transitions (`server/groupcart.test.ts`).
- tRPC procedure behaviour with mocked persistence: organizer-only create/status/verify, non-organizer ledger rejection, join/payment error mapping, and verified-payment non-downgrade (`server/order.test.ts`).
- Pi integration configuration tests for Mainnet-default sandbox flags, Bearer token extraction, and missing-token rejection (`server/platform.test.ts`).
- Stateless Pi-only logout behaviour (`server/auth.logout.test.ts`).

See [TESTING.md](TESTING.md) for the full manual flow checklist.

## Demo guide (judge walkthrough)

1. **0:00â€“0:20** â€” Open `/`. The hero explains the problem, shows the shared order preview, animated metrics, and flowing particle background.
2. **0:20â€“0:45** â€” Scroll to the interactive threshold demonstration; move the quantity slider and watch the active price tier change. Open `/overview` from the navigation for architecture, data model, API, security, and roadmap.
3. **0:45â€“1:30** â€” Open `/app`. Without a session you see a clearly labelled demo preview. Sign in with Pi inside Pi Browser (Mainnet) to load the persisted seeded order with participant ledger and timeline.
4. **1:30â€“2:30** â€” Open the order workspace, change quantity, join, submit a payment reference (stays Submitted), then as organizer verify it or run the Pi payment flow (becomes Verified after server confirmation).
5. **2:30â€“3:00** â€” Use organizer lifecycle controls to move the order state and confirm the timeline updates.

## Known limitations

- **Pi Mainnet listing steps are external:** developer KYC, domain validation (`PI_VALIDATION_KEY` build env → `/validation-key.txt`), app wallet + Incoming Multisig Wallet approval, Mainnet listing review, PiNet subdomain registration, and one real Mainnet User-to-App payment confirmation. The code is configured for Mainnet by default; the account and wallet steps must be completed in the Pi Developer Portal.
- **Pi Browser Mainnet payment E2E** must be completed on the registered production HTTPS domain after the Mainnet app wallet is connected.
- **No database configured** means `/app` runs as a labelled preview; mutations explain that sign-in and persistence are required.
- **Community membership is pilot-scoped:** each organizer gets one pilot community, and shared invite links / multi-member community roles are not implemented yet.
- **Manual payment verification** is organizer-reviewed and separate from Pi on-chain verification. A pasted reference is never auto-verified.
- **No admin moderation UI**, notifications, delivery logistics, escrow, refunds, or dispute workflow.
- **Seed data** is created for a new pilot community only; existing communities are not overwritten.

## Roadmap

- Complete Pi Mainnet end-to-end payment verification on the registered production domain.
- Add invite links and explicit community membership roles instead of one pilot community per organizer.
- Add an organizer review queue for `needs_review` payments and deadline reminders.
- Export the participant ledger for organizer reconciliation.
- Support multiple orders per community while keeping the one-product, one-pickup pilot focus.
- Add browser-level component/flow tests for the seeded join and payment journey.

## Pi Next / Mainnet deployment checklist

GroupCart is configured for **Pi Mainnet by default** (Pi Next is Mainnet-only):

1. Create a **Mainnet** app in the Pi Developer Portal (network is permanent; Testnet apps cannot be converted).
2. Set Railway env: `DATABASE_URL`, `PI_NETWORK_API_KEY` (Mainnet app Server API Key), `PI_SANDBOX=false`.
3. Set Vercel env before build: `VITE_PI_SANDBOX=false`; replace the Railway placeholder in `vercel.json` and redeploy.
4. Run `pnpm db:migrate` against the production database.
5. When the Developer Portal returns the domain validation key, add it to Vercel as `PI_VALIDATION_KEY` (do not commit it) and redeploy. The build writes `/validation-key.txt`; confirm `https://<your-domain>/validation-key.txt` matches exactly.
6. Complete the Developer Portal checklist: app wallet keypair, Incoming Multisig Wallet application for U2A payments, verified production URL, English name/description, logo, preview images, privacy policy link (`/privacy`), PiNet subdomain.
7. Submit the Mainnet listing for review, then test one real Mainnet User-to-App payment end to end.
8. In the Pi Next hackathon dashboard, select the Mainnet app, save a public â‰¤3 minute demo video link, and submit before the deadline.

## Privacy and license

- Privacy policy: served at `/privacy` and documented in [client/src/pages/Privacy.tsx](client/src/pages/Privacy.tsx). It covers Pi identity data, order/payment records, non-custodial boundaries, retention, and contact.
- Terms of service: served at `/terms` and documented in [client/src/pages/Terms.tsx](client/src/pages/Terms.tsx). It covers acceptable use, non-custodial payments, organizer-managed fulfillment, and disclaimers.
- License: [MIT](LICENSE).
- Brand assets: [groupcart-logo.svg](client/public/groupcart-logo.svg), [groupcart-logo.png](client/public/groupcart-logo.png) (512Ã—512), [groupcart-wordmark.svg](client/public/groupcart-wordmark.svg), and [og-image.svg](client/public/og-image.svg).

## Project documentation

- [License](LICENSE)
- [Privacy policy page](client/src/pages/Privacy.tsx)
- [Hackathon readiness brief](Hackathon.md)
- [Design system](DESIGN_SYSTEM.md)
- [Architecture](ARCHITECTURE.md)
- [Database](DATABASE.md)
- [Security](SECURITY.md)
- [Pi integration](PI_INTEGRATION.md)
- [Code style](CODE_STYLE.md)
- [Testing](TESTING.md)
- [Agent instructions](AGENTS.md)
- [Build phases](PHASES.md)
- [Plan](plan.md)
- [TODO](TODO.md)
