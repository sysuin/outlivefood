# Outlive Food

QR menus for restaurants, cafes, bars and resorts in the Philippines. *Menus that outlive the paper.*

One permanent QR code per table opens a fast, large-type mobile menu in English, Filipino, Korean, Chinese or Japanese. Owners edit the menu, prices and sold-out items from their phone, and every printed code keeps working.

## What's in the MVP

- **Marketing site**: home with a live demo, pricing (draft peso plans), Makati pilot sign-up form, privacy notice.
- **Guest menu** (`/t/<code>` per table, `/m/<slug>` for the venue link): photo-first, one-tap text size, search, dietary filters, sticky category bar, timed menus (breakfast, happy hour) in Philippine time, sold-out labels, language switcher, venue info (hours, map, Wi-Fi with copy button, phone, Messenger, Viber, Instagram, Facebook, Google review button). One HTML response, no framework.
- **Owner dashboard** (`/admin`): setup checklist, venue settings and logo, categories and items with photos (resized in the browser), labels, translations per item, one-tap sold-out switch, inline price edits, table QR codes (add, rename, remove, download SVG), printable table tents and stickers, analytics (opens per day, busiest hours, by table, most viewed dishes, languages).
- **Optional AI features** (off by default because they cost money per use): import a menu from photos or a PDF, and auto-translate the whole menu. Both use the Claude API.

## Stack

Cloudflare Workers + [Hono](https://hono.dev) + D1 (SQLite), static assets from Workers Assets. Runs on Cloudflare's free tier.

```
src/index.js        routes (site, guest menu, admin)
src/views/*.js      HTML templates (hono/html, auto-escaped)
src/auth.js         PBKDF2 passwords, signed session cookie
src/ai.js           Claude photo import and translation (optional)
src/lib.js          plans, languages, money, Manila time helpers
migrations/         D1 schema and the demo venue
public/             CSS, favicon, small admin script
test/               end-to-end smoke test
```

## Run locally

```sh
npm install
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev            # http://localhost:8787
npm test               # in another terminal, runs against the dev server
```

The demo venue is at `/m/demo` (table links `/t/demo1` to `/t/demo3`).

## Deploy

The D1 database `outlivefood` already exists and has all migrations applied (see `database_id` in `wrangler.toml`).

Easiest, no API token needed: in the Cloudflare dashboard go to **Workers & Pages → Create → Import a repository**, pick `sysuin/outlivefood`, keep the deploy command `npx wrangler deploy`, and deploy. Every push to `main` then redeploys.

From a terminal instead: `npx wrangler login` then `npm run deploy`.

New migrations: `npm run db:migrate:remote`.

### Settings

| Name | Where | Purpose |
|---|---|---|
| `BASE_URL` | var | Set to `https://outlivefood.com` once the domain points to the Worker, so QR codes always use it. Until then links use the address the page was opened on. |
| `SESSION_SECRET` | secret, optional | Cookie signing key. If unset, one is generated once and kept in the `settings` table. |
| `AI_FEATURES` | var | `"1"` turns on photo import and auto-translate. |
| `ANTHROPIC_API_KEY` | secret | Needed only with `AI_FEATURES=1`. |

**Before printing QR codes for real venues, point outlivefood.com at the Worker and set `BASE_URL`.** Codes printed with a workers.dev address will only work as long as that address does.

## Notes

- Password hashing uses PBKDF2-SHA256 with 25,000 iterations to stay inside the free plan's CPU limit per request. The count is stored with each hash, so it can be raised later without breaking existing logins.
- Photos are stored in D1 (max ~900 KB each after in-browser resizing) and cached at Cloudflare's edge. Move them to R2 when volume grows.
- Plans are enforced for table count and number of languages. New venues start on a 30-day `pilot` plan. Billing is not built yet.
