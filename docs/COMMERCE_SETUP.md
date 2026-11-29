# Checkout, customer accounts and administrator setup

The code is implemented and tested locally. No real Supabase/PayPal account or administrator identity has been created by this task. There are no default credentials.

## Review locally

Start the app with `npm run dev`, then use:

- `/products` → select a binder → Add to bag → `/cart` → `/checkout`.
- `/account` for customer sign-in, sign-up and password recovery.
- `/admin` to preview the business dashboard. Preview never exposes real customer data or saves business settings.

The checkout captures recipient, street, optional unit, city, province/region, postal code, country, email and optional phone. In preview mode it validates the address and shows the product subtotal. Real shipping, tax, payment, account sessions and saved orders require the connections below. No fictional delivery rate or arrival promise is displayed.

## Connect Supabase

Use a dedicated development Supabase project in the intended Canadian region. In an ignored `.env.local`, configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, pooled `DATABASE_URL`, direct `DIRECT_DATABASE_URL`, and `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. Keep secrets in Render environment groups for deployment.

Run `npm run db:migrate` followed by `npm run db:seed`. The seed remains unpublished, stock starts at zero, and existing business edits are not overwritten. Set `CATALOG_MODE=database` and restart the app after setting credentials.

In Supabase Auth, enable email/password authentication and email confirmation, configure your email delivery provider, and allow the callback URLs for your app. The app uses `/auth/callback`, with `/auth/callback?next=/account/password` for password recovery. Keep the project Site URL and allowed redirects aligned with the exact localhost/deployed origins. Confirm the recovery flow using a fresh email link.

See [Supabase SSR guidance](https://supabase.com/docs/guides/auth/server-side/creating-a-client) and [TOTP authentication](https://supabase.com/docs/guides/auth/auth-mfa/totp).

## Provision the first owner

1. Create your own customer account through `/account` and confirm its email.
2. From a trusted operator terminal in the app folder, run `npm run admin:bootstrap -- owner@example.com`, substituting the account's actual email. This uses the server-only service credential and writes the owner grant/audit record in a transaction. It refuses if any owner already exists. Never paste credentials into chat or add them to Git.
3. Sign in and open `/admin`. Set up your authenticator and verify its six-digit code. The database role and AAL2 assurance are checked again for every admin API request.

Customer sign-up never sets roles. User-editable profile/metadata fields cannot grant administrator access. Staff can operate catalogue/fulfilment/bookings; shipping/tax settings require owner access. No web endpoint provisions or promotes administrators.

## Configure the shop

In `/admin` → **Inventory**, review each product price in CAD cents, set available stock and publish the approved records. Stock represents availability remaining after active checkout reservations.

In **Shipping & tax**, set:

- Optional dispatch city; the dispatch country is Canada.
- Minimum and maximum handling business days.
- Each shipping service name, destination country, optional province/region codes and postal prefixes.
- CAD-cent shipping rate, optional free-shipping threshold, and minimum/maximum transit business days.
- Explicit approved tax rules keyed by destination, for example `CA:ON`. The code does not assume a province's registration or tax treatment. Consult the business accountant before entering real values.

For Canadian addresses, use province/territory codes from the checkout selector. For other countries, region values must match the configured service/tax rule. Destination services can overlap when customers may choose between delivery speeds.

The estimate combines handling plus transit weekdays. It excludes weekends; public holidays and carrier delays may extend delivery. The order's stored dates are recalculated from the verified payment confirmation using the originally agreed day range. The estimate is informational, not a live carrier quote or guarantee.

Supply approved privacy, shipping, cancellation/refund and terms content before enabling checkout. Missing shipping/tax rules block payment even if checkout is enabled. Set `BOOKING_REQUESTS_ENABLED=true` only after booking privacy/policies are ready.

## Connect PayPal sandbox

Set `PAYPAL_ENV=sandbox`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` and `PAYPAL_WEBHOOK_ID` from the sandbox business app. The client ID may be sent to PayPal's browser SDK; the secret and webhook ID remain server-only. Keep `DEMO_MODE=false`.

Register an HTTPS webhook pointing to `/api/paypal/webhook` and subscribe to `PAYMENT.CAPTURE.COMPLETED`. A localhost server needs a suitable HTTPS development endpoint or a deployed test environment for actual PayPal webhook delivery. Configure `NEXT_PUBLIC_SITE_URL` to the tested origin; cross-origin mutation requests are rejected.

Test with a sandbox buyer account. The server creates/captures the order and verifies internal order reference, amount and currency. Only a verified payment webhook changes pending to paid. The order status page polls for confirmation, and the admin cannot manually mark an unpaid order paid.

See [PayPal Orders v2](https://developer.paypal.com/docs/api/orders/v2/) and [webhook signature verification](https://developer.paypal.com/docs/api/webhooks/v1/#verify-webhook-signature_post).

Checkout creation reserves stock for 30 minutes. The Render Blueprint includes a five-minute expiry job; `npm run checkout:expire` also runs it directly. Reservations in capturing/captured/completed states are never automatically released. If a provider/network error leaves a capture uncertain, inspect the sandbox transaction and replay its verified webhook before changing inventory. Automatic reconciliation and refund/reversal event handling remain launch work.

Order creation, payment confirmation and admin status changes write outbox events. Email dispatch is not implemented yet; do not rely on automatic email receipts or booking notifications. Customers can view account order history, and guest order details are accessible in the checkout browser using its session token.

## Before real payments

Keep this integration in sandbox until the actual provider flow, email delivery, legal content, shipping/taxes, customer Auth/MFA and Supabase REST RLS checks pass against the intended services. No live payments were executed in this task. Switching provider credentials/environment is a separate operator action after those launch tasks are complete.

## Shopping assistant (Groq)

Set `GROQ_API_KEY` in Render's environment settings; never commit or use a NEXT_PUBLIC key. `GROQ_MODEL` defaults to `openai/gpt-oss-20b` and can select another compatible text chat model available to your Groq account. The server calls only https://api.groq.com/openai/v1/chat/completions. See https://console.groq.com/docs/text-chat and https://console.groq.com/docs/models.

The chat sends bounded user/assistant messages and public catalog data only. It has no order/account access or action tools. No key means an honest unavailable message. Requests have a 20-second timeout, 1,500 output-token cap, per-client hourly limit of 20 and an instance-wide hourly cap of 100. Preview counters are in memory; database mode uses persistent per-client counters. Configure provider spend limits before enabling; instance counters reset on restart and need shared storage before horizontal scaling.

## User management

The Users tab is owner-only and requires MFA, database connection and the server-only Supabase service key. It lists paginated Auth accounts, joins public display names from private customer profiles, and permits suspension/restoration of customer accounts with a mandatory audit reason. Self and business administrator accounts are protected. The server rechecks Auth suspension for signed-in requests, including existing access tokens. Every mutation records an audit intent before the Auth API call and records completion/failure afterward; an external API and database cannot share one transaction, so interrupted attempts remain visible for reconciliation. Account creation uses normal customer sign-up. Business roles remain in the existing owner provisioning process; the UI does not grant roles or delete accounts.

## Business dashboard workspaces

`/admin` defaults to an overview with Orders, Payments, Products, Rental inventory, Photo packages, Bookings, Shipping & tax, Customers, Users, AI knowledge, SEO and Activity. Catalogue create/edit actions are validated, audited, and protected by business roles plus MFA. Archive by unpublishing to preserve historical references. The image selector uses the bundled image library; new media upload is not part of this editor.

Payments shows the latest 100 persisted provider transactions with order/customer references and links to PayPal. There is no manual paid switch or direct refund action. Refunds/disputes remain provider operations; automatic refund/reversal reconciliation remains launch work as noted above.

Knowledge and SEO are stored as separate validated documents in the existing private `commerce_settings` table. No new table or permissive client policy is needed. Only the owner can save these settings. Only published knowledge facts enter the assistant prompt; drafts and all private customer/payment data stay out. Per-page SEO controls titles/descriptions and social metadata for key public routes. Preview noindex and robots rules remain enforced independently of editor content.

The temporary token-protected prototype seed adds three reserved example.com test customers through the supported Auth Admin API and joins their private profiles. It imports the existing eight products and seven rentals as drafts with zero product stock, preserves existing edits, and adds draft knowledge topics. Repeated seed calls preserve existing accounts/items. No fake paid orders or transactions are inserted. Credentials are kept outside the repository. The setup token is removed from Render after use.

## Prototype password-only administration

At the owner’s request, `PROTOTYPE_ADMIN_PASSWORD_ONLY=true` skips the authenticator step after password sign-in and database role validation. It is permitted only with `CATALOG_MODE=preview` and `PAYPAL_ENV=sandbox`; other modes fail closed. Customer and suspended accounts remain blocked. Set it to false before enabling live trading to restore the authenticator requirement.

## Client showcase dataset

The operator-token-protected `/api/admin/bootstrap/showcase` route works only in preview + PayPal sandbox. It adds six `demo-customer-XX@example.com` customers and two `demo-*-staff@example.com` staff accounts. Existing non-demo email collisions are rejected. One new customer is initially suspended. All demo users have server-controlled prototype metadata; no owner is added. Existing accounts and business records are preserved on rerun.

The dataset includes 13 orders, 10 simulated payment rows (`DEMO-PAYMENT-*`, statuses `demo_completed`/`demo_refunded`), 8 rental requests, 5 photo enquiries and 2 draft photography packages. Fixed `dddddddd-dddd-4ddd-8ddd-*` record IDs make retries idempotent and identify demo records across admin/customer views. No payment API calls or customer emails are sent. Demo status updates do not queue notification jobs. Product stock has artificial values only for presentation; it is set on the first showcase seed and subsequent seeds preserve edits.

`SHOWCASE_DATA_ENABLED=true` displays the admin demo banner. Linked artificial customers can see their own demonstration purchases in account history; real accounts cannot access them. All demo data must be removed or separately archived before a real launch, including demo staff, synthetic stock and confirmed rental dates. Do not treat simulated purchases as revenue, fulfilment instructions, or proof of a PayPal integration test. Restore real stock and approved business data before enabling database catalogue mode or live payments. The temporary setup token is cleared after seeding. Login passwords stay in a private local file outside Git.
