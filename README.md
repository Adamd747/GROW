# GROW

Your marketing team in your pocket. GROW writes and launches ads, answers new leads in seconds, keeps every lead in a built-in CRM, and shows which ads bring in paying jobs.

This is a complete starter app: real logins, your own database, payments, AI, and ad platform connections. You own all of it.

## What's built

| Area | What it does |
| --- | --- |
| Sign up and onboarding | Email and password accounts, business profile setup, plan picker |
| Home | Profit from marketing, won revenue, ad spend, return on ad spend, average reply time, close rate, a "needs your attention" list, lead pipeline, and ads ranked by real revenue |
| CRM | Pipeline by stage with search, customer list with lifetime value, follow-ups with due dates, a reply timer on every new lead, activity log, call/text/email buttons |
| AI | Writes 3 ad options, drafts texts (first reply, quote follow-up, appointment reminder, review request, repeat-work check-in), and an assistant that answers from your own numbers |
| Instant reply | Optionally texts new leads back within seconds through Twilio (Growth and Pro plans) |
| Ads | Ad library with spend, won jobs and return per ad; launch Facebook and Instagram campaigns (created paused); turn them on or off |
| Ad accounts | Connect Meta, Google Ads and TikTok; results sync daily and on demand |
| Lead capture | A private link and a ready-made website form that drop leads straight into the CRM |
| Billing | Stripe subscriptions with a 7-day trial, plan limits, billing portal |
| Compliance | Privacy policy, terms, data deletion page, and Meta's data deletion callback |

## Tech

Next.js 15 (App Router) and TypeScript · Supabase (Postgres, logins, row-level security) · Anthropic Claude API · Stripe · Meta Marketing API · Google Ads API · TikTok Marketing API · Twilio. Hosted best on Vercel.

## Set it up

You need free accounts at GitHub, Vercel, Supabase and Stripe, plus an Anthropic API account (pay per use).

1. **Database.** Create a Supabase project. Open SQL Editor, paste all of `supabase/schema.sql`, and run it. In Authentication > URL Configuration, set the Site URL to your app's address and add `https://YOUR-DOMAIN/auth/callback` as a redirect URL.
2. **Keys.** Copy `.env.example` to `.env.local` and fill in the values. Each line says where to find it. On Vercel, add the same values under Project > Settings > Environment Variables.
3. **Run it on your computer** (optional): install Node.js 20 or newer, then run `npm install` and `npm run dev`, and open http://localhost:3000.
4. **Put it online.** Push this folder to a GitHub repository, then import it in Vercel. Vercel builds it and gives you a live address. Every push to GitHub goes live automatically. The daily results sync runs from `vercel.json`. Set `CRON_SECRET` so only Vercel can trigger it.
5. **Stripe.** Create three monthly prices (Starter $29, Growth $79, Pro $149) and put their IDs in the `STRIPE_PRICE_*` keys. Add a webhook endpoint for `https://YOUR-DOMAIN/api/stripe/webhook` with the events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`, and copy its signing secret into `STRIPE_WEBHOOK_SECRET`. Turn on the Customer Portal in Stripe settings.

## Ad platform approvals

Each platform works with your own test accounts right away. To let other businesses connect, you need approval.

- **Meta:** create an app at developers.facebook.com and add Facebook Login and Marketing API. Set the OAuth redirect to `https://YOUR-DOMAIN/api/meta/callback`, the Privacy Policy URL to `/privacy`, and the Data Deletion Callback URL to `https://YOUR-DOMAIN/api/meta/data-deletion`. Complete Business Verification, then request Advanced Access for `ads_management`, `ads_read`, `business_management`, `pages_show_list` and `pages_read_engagement` in App Review, with a screen recording of each permission in use.
- **Google Ads:** create an OAuth client in Google Cloud with the redirect `https://YOUR-DOMAIN/api/google/callback`, and a Google Ads manager account. Google has been changing how API access is granted, so check the current steps at developers.google.com/google-ads/api before you apply.
- **TikTok:** create a developer app at business-api.tiktok.com with the redirect `https://YOUR-DOMAIN/api/tiktok/callback`, and apply for Marketing API access.

## Texting

Twilio powers instant replies and the Send text button. US business texting requires A2P 10DLC registration in Twilio before messages deliver reliably. Only text people who contacted you or agreed to receive texts.

## Using a website builder instead

Tools such as Lovable, Bolt, Replit and v0 can import a GitHub repository. Push this folder to GitHub, import it there, and add the same environment variables. Ask the tool to keep the existing structure when you request changes.

## What to do before launch

- Replace the bracketed items in `app/privacy/page.tsx`, `app/terms/page.tsx` and `app/data-deletion/page.tsx` (email, address, dates).
- Have an attorney review the privacy policy and terms.
- Test the whole flow with Stripe test mode and your own ad accounts.
- Add your logo and app icon in `public/` if you want one beyond the built-in mark.

## Project map

```
app/
  page.tsx                 Landing page
  login, onboarding, plans Sign up flow
  (app)/dashboard          Home
  (app)/crm                Pipeline, customers, follow-ups, lead detail, new lead
  (app)/ads                Ad library, AI ad writer, ad detail and launch
  (app)/assistant          AI assistant
  (app)/settings           Plan, ad accounts, profile, lead capture, account
  api/                     AI, texting, lead capture, sync, Meta, Google, TikTok, Stripe
components/                Interface pieces
lib/                       Database, AI, ad platform, billing and CRM logic
supabase/schema.sql        Database tables and security rules
```
