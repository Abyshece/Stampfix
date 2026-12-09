# Stampfix

Digital loyalty stamp cards for cafés and small shops. Customers keep their card in
Apple Wallet or Google Wallet, and every shop gets a public Business page at
`stampfix.app/<code>` with its stamp card, deals, ordering and campaigns.
Live at [stampfix.app](https://stampfix.app).

Plans are Free (up to 50 customers) and Pro, billed through Stripe.

## Stack

- **Frontend:** React 19, Vite and TypeScript, as a single-page app. Translations with
  i18next in English and German (`src/locales/`).
- **Backend:** Supabase: Postgres (`supabase/migrations/`) and Edge Functions
  (`supabase/functions/`) for wallet passes, Stripe billing, stamp tokens, email and outreach.
- **Hosting:** Vercel. `vercel.json` holds the rewrites and security headers, and `api/` holds
  the Vercel functions for the sitemap and the server-rendered blog and Business pages.
- **Services:** Stripe, Resend (email), Cloudflare Turnstile (bot check), Sentry (errors),
  Apple and Google Wallet.

## Run it locally

```bash
npm install
cp .env.example .env   # then fill in the values
npm run dev
```

Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are required. Sentry, Turnstile and
Stripe switch themselves off when their keys are blank. `.env.example` says where each key
comes from.

`npm run build` type-checks (`tsc -b`) and builds into `dist/`.

## Where things are

| Path | What it is |
| --- | --- |
| `src/site/` | The public website. `src/site/siteDesign.ts` switches between it and the previous site in `src/components/marketing/`. |
| `src/components/` | The merchant dashboard, customer card pages, onboarding and admin panel. |
| `src/pageLooks/` | Ready-made looks for Business pages. |
| `src/lib/`, `src/services/` | Shared helpers and the Supabase calls. |
| `supabase/migrations/` | Database schema, in order. |
| `supabase/functions/` | Edge Functions. Their secrets are set with `supabase secrets set`, never in `.env`. |
| `api/` | Vercel functions (sitemap, blog SSR, Business page SSR). |
| `browser-extension/stampfix-phone/` | Chrome extension that shows Instagram beside the admin panel for outreach. See its README. |

## Deploying

- **Website:** merging to `main` deploys to Vercel.
- **Database:** run each new file in `supabase/migrations/` in the Supabase SQL Editor.
- **Edge Functions:** `supabase functions deploy <name>` for each function that changed.

A pull request that needs a migration or a function deploy says so in its description.

## Seasonal

Christmas decorations on the website turn on by themselves from 20 November to 6 January.
Add `?xmas=1` or `?xmas=0` to a URL to force them on or off.
