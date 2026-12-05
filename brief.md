# Billur Bakery: brief

Updated: 2026-12-05

## Qisqacha (oʻzbekcha)

Billur Bakery uchun Telegram mini app: shirin nonlar, pishiriqlar va boshqa mahsulotlar onlayn doʻkoni.
Avval dizayn va funksiyalar 100% tayyor boʻladi (namuna maʼlumotlar bilan), keyin backend: Firebase, bot token, GitHub, Vercel.
Dizayn yoʻnalishi: **A · Issiq Novvoyxona** (`directions/choice.md`). Tillar: oʻzbek (lotin) + rus.

## What

- Type: Telegram Mini App (online shop) + Telegram bot; web admin panel comes later.
- Client: Billur Bakery (bakery: sweet breads, pastries, cakes, drinks and more).
- Main user action: pick products, put them in the cart, place an order.
- Languages: Uzbek (Latin, oʻ gʻ with U+02BB) and Russian, with a language switcher.

## Screens (mini app)

1. Home: logo, search, hero carousel, categories, popular products, promo banner
2. Catalog: category filter, search, product grid
3. Product: photos, description, weight or portion, quantity, add to cart, favourite
4. Cart: items, quantities, promo code, totals
5. Checkout: delivery or pickup, address, time, comment, payment (cash for now)
6. Order placed + receipt
7. Orders: history, status tracking, reorder
8. Favourites
9. Promotions list
10. Profile: name, phone, addresses, language

## Features confirmed by the user (2026-12-05)

- Delivery + pickup
- Favourites + order history
- Promotions + promo codes
- Online payment (Click / Payme): **not selected**, so cash on delivery only for now
- Admin panel: later. Reference: `D:\BIG PROJECTS\ecommercyfor-musa` (may be copied from; that project must not be changed).

## Materials

- Logo: the user has one (to be dropped into `assets/logo/`).
- Product photos: none yet. Sample products first; photos generated in the chosen style, replaced by real ones later.
- Menu with prices: none yet. Sample data until the real list arrives.

## Stack (decided 2026-12-05)

React 19 + TypeScript + Vite 8 + Tailwind 4, the same stack as `ecommercyfor-musa` (the user asked for React).
This PC has no npm, yarn or bun: `node_modules` was copied from the MUSA project with `tools/copy_deps.py`.
Run: `node ./node_modules/vite/bin/vite.js` (dev, port 5173). Type-check: `node ./node_modules/typescript/bin/tsc --noEmit`.
Styles are written in design pixels in `tools/styles.src.css` and converted with `python -I tools/px2rem.py`.
QA screenshots of every screen: `python -I tools/qa_shots.py uz` (dev server must be running).

## Admin panel and bot (started 2026-12-05)

- Admin panel: `admin.html` + `src/admin/` (same Vite project). Pages: dashboard, orders, products, categories, banners, promo codes, customers, settings.
- Shared database: `src/lib/db.ts`. Design phase = localStorage shared by all tabs of one browser, so the admin panel and the mini app see each other's changes at once. Backend phase = only this file changes (Firestore).
- Login: one demo password from `.env.local` (`VITE_ADMIN_PASS`). Firebase Authentication with roles replaces it.
- Bot: `bot/` (aiogram 3, like the MUSA bot). Needs `bot/.env` with `BOT_TOKEN`. The mini app and the admin panel report orders to it through the local API (`bot/api.py`, `VITE_BOT_API`); the server API replaces that later.
- Not done until the backend exists: data shared between devices, staff accounts, status buttons inside Telegram, the mini app opened from the bot (needs an https address).

## Order of work

1. Design + all functions with sample data (no backend)
2. Backend: Firebase, bot token, GitHub, Vercel
3. Admin panel

## Constraints

- PC: 7 GB RAM, C: nearly full, D: about 300 MB free (2026-12-05). Everything stays on D:.
- Pinterest pins are layout and style references only; no pin image ships in the product.
