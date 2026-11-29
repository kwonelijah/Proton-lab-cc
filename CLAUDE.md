# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The website for Proton Lab CC (protonlab.cc), a cycling apparel brand: a retail shop, a custom-kit enquiry flow, and password-gated club shops. The repo holds two separately deployed projects:

- **Website** (repo root) — Next.js 14 App Router, TypeScript, Tailwind, Zustand. Deployed by Vercel on every push to `main`.
- **Backend** (`protonlab-backend/`) — plain Node ES-module Vercel serverless functions (Stripe, Resend, Vercel Blob, Google Sheets). Deployed by `.github/workflows/deploy-backend.yml` on pushes to `main` that touch `protonlab-backend/**`. It has its own detailed guide at `protonlab-backend/CLAUDE.md` — read it before backend work.
- **Order dashboard** (`protonlab-backend/dashboard/`) — the hosted admin dashboard for orders, club shops, stock and analytics, served by the backend at `/dashboard` behind a login. It ships with the backend deploy and is documented in the backend guide.

Design, copy and component rules live in `CLAUDE/protonlabbrand.md` (palette, typography, grid and hairline rules, component specs, copy standards, accessibility). Read it before any UI or copy change, and update it when a component's behaviour changes. Product copy source: `Proton_Lab_Product_Pages.md`.

## Commands

Website (repo root):

```bash
npm run dev            # next dev on :3000 (predev runs the stock sync)
npm run build          # production build; also the type check gate before pushing
npx tsc --noEmit       # type check only
npm run lint           # next lint
npm run sync-stock     # inventory/stock.csv -> data/stock.json
npm run audit:stripe   # cross-check pricelist / catalogue / club tiles / price maps / delivery flags / live Stripe; must end "NO ISSUES"
node scripts/stripe-audit.mjs --static   # same audit without network
node scripts/stripe-sync.js              # create Stripe products/prices, rewrite both stripe-products.json files
```

The website has no test suite. Backend tests:

```bash
cd protonlab-backend
npm test                                   # node --test test/*.test.mjs (no network, no keys)
node --test test/bank-transfer.test.mjs    # a single test file
```

Backend handler tests replace the `stripe` package with `test/mock-stripe.mjs` through the loader hook in `test/hooks.mjs`.

## Git and deployment

- Pushing to `main` is a production deploy for both projects. There is no staging branch.
- This checkout is shared between sessions and is often left on a feature branch. Run `git branch --show-current` before committing. If it is not `main`, do not switch branches under the other session: add a temporary worktree on `main`, commit and push from there, then remove it.
- `npm run dev` and `npm run build` regenerate `data/stock.json`. Keep that file out of unrelated commits.
- The nightly backend stock sync commits `inventory/stock.csv` to this repo through the GitHub API, so `main` moves without local pushes. Fetch before pushing.

## Website architecture

**Data flow.** Products are a static catalogue in `data/products.ts`. Components never import from `data/*` directly; everything goes through `lib/api.ts`, which is the future Shopify adapter and applies three overlays at read time:

- *Shop gate* — `SHOP_MODE` plus the `SUMMER_2026_HANDLES` set decide which products are live. A product that is not live is absent from the shop and its `/products/<handle>` URL 404s. Club shops bypass the gate through `getClubProductByHandle`.
- *Stock* — `withStock` replaces `availableForSale` per variant from `data/stock.json`, which `scripts/sync-stock.mjs` compiles from `inventory/stock.csv` (see `inventory/README.md`). Sold-out retail products stay listed, ordered last by `orderForShop`.
- *Currency* — `middleware.ts` sets display-currency and country cookies from Vercel geolocation on every page request. EUR display prices come from `data/stripe-products.json`, the same file the backend charges from. Because pages read the currency cookie, product routes render per request.

**Shop categories.** `lib/shop-categories.ts` maps product `tags` to the shop FILTER categories. The shop grid, the club landing grids and the product page's Other Products row all use it.

**Club shops.** `data/clubs.ts` defines each club: password, order window dates, product tiles, and the flags `centralDelivery`, `collectionOption` and `bankTransfer`. Club prices are in `data/club-prices.json`. Routes are `/custom/club/[handle]` (gate and landing grid) and `/custom/club/[handle]/[productHandle]`. Each delivery and payment flag must also appear in the matching list in `protonlab-backend/config/shipping.js`; `npm run audit:stripe` fails when they drift. The backend also reads `data/clubs.ts` from GitHub for the order dashboard, so keep its shape parseable.

**Cart and checkout.** `stores/cart.ts` (Zustand) feeds `components/ui/CartDrawer.tsx`. Orders never pass through a Next route. `lib/checkout.ts` posts to the backend at `NEXT_PUBLIC_BACKEND_URL`: `/api/create-checkout-session` for Stripe, or `/api/bank-transfer-order` for bank-transfer clubs, which lands on `/order-received`. The backend owns prices, the charged currency (bound to the delivery region), order records and every customer email. The browser only sends handle, size and quantity, plus attribution from `lib/attribution.ts`.

**Next API routes** (`app/api/*`) are limited to the contact form, reviews and a proxy for the women's survey, all sending through Resend.

**Adding a product or price** touches several files in a fixed order: `data/products.ts`, `inventory/stock.csv`, the live-handles set in `lib/api.ts`, `PLPricelist.csv`, optionally `data/club-prices.json`, then `stripe-sync` and `audit:stripe`. The full checklist is in `protonlab-backend/CLAUDE.md`. Never hand-edit either `stripe-products.json`.

## Conventions worth knowing

- Layout is full-bleed, zero-gutter grids with 1px `proton-black` hairlines, 4 columns on desktop and 2 on phones. Product tiles use `components/ui/ProductCard.tsx` with `variant="shop"` and the `CARD_LABEL` text style.
- Product images follow a 2000px long-side convention. Bump the `?v=` query when replacing an image in place.
- Modules carry dated comments explaining why a rule exists. Keep them accurate when changing behaviour.
- Some sections of `CLAUDE/protonlabbrand.md` describe earlier phases, such as the cart being club-only. Where the doc and the code disagree, the code is current; correct the doc as part of the change.
