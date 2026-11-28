# Publishing Direct Distribution

## Status on 27 November 2026

The app is deployed at https://direct-distribution-ca.onrender.com from https://github.com/TakundaVito/direct_distribution_ca (`main`). Render service `srv-dc4g7956e07s73f5m0o0` is in My Workspace, Ohio, on the Free plan with automatic deployment enabled. The initial deployment of commit `ce19a60b10c55a5ebe0940cfe661483ac5359828` is live. HTTP checks returned 200 with Content-Security-Policy for /, /products, /rentals, /checkout, /account and /admin.

A dedicated Supabase project, Direct Distribution CA (`kpjzjchzureiihnkvjyk`), is healthy in Canada Montreal under Vitaw Technologies. The five schema migrations are applied, including moving btree_gist into the extensions schema. All 18 application tables have RLS enabled. The security advisor reports only informational notices for intentionally private tables with no client policies. The existing unrelated Supabase project was not modified.

The hosted app currently uses CATALOG_MODE=preview and BOOKING_REQUESTS_ENABLED=false. The database schema is prepared, but private connection credentials, Auth configuration, the owner identity and PayPal sandbox credentials still need configuration before accounts, stored bookings and checkout can be activated. Enter secrets in the provider dashboards, never in Git. Follow COMMERCE_SETUP.md before enabling database mode.

Render: https://dashboard.render.com/web/srv-dc4g7956e07s73f5m0o0
Supabase: https://supabase.com/dashboard/project/kpjzjchzureiihnkvjyk

PayPal remains in sandbox. No live financial transactions, DNS changes or paid resources have been initiated.

## Online review deployment

`render.preview.yaml` deploys the existing Next.js app on a single Render Free web service in catalog preview mode. It needs no database secrets, migrations or paid cron. Health checks use `/` because the database health endpoint correctly returns 503 when no database is connected.

The app automatically uses Render's `RENDER_EXTERNAL_URL` for canonical links and same-origin form checks when `NEXT_PUBLIC_SITE_URL` is not explicitly set. This avoids a hosted preview accidentally validating forms against localhost. An explicit custom domain remains supported.

This publishes a review version of the actual app: products, rental pages, bag, draft delivery form, account screens and read-only admin preview. It does not activate registration, persistent bookings, order placement or payment. Render's Free service can sleep when idle and is intended for preview, not a production shop. See [Render Free service guidance](https://render.com/docs/free) and [automatic environment variables](https://render.com/docs/environment-variables).

## Business deployment

Use `render.yaml` only after connecting the repository and Supabase project and configuring the required environment group. This blueprint includes paid web instances and a checkout-expiry cron; review the actual hosting charges before provisioning it.

Follow [commerce setup](COMMERCE_SETUP.md) to apply migrations, confirm stock/prices, configure Auth redirects, provision the owner, enforce TOTP, approve policies and shipping/tax rules, and test PayPal sandbox. Keep PayPal in sandbox. The existing Shopify domain has not been changed, and DNS cutover is a separate step after the hosted app is verified.

The app uses Node/Postgres server features. The available Sites hosting runtime is different, so this task preserves the agreed Render/Supabase stack instead of rewriting the app for another host merely to obtain a URL.

The Git source prerequisite and online preview deployment are complete. Commerce activation remains pending the private credentials and business settings described above.

The user selected `TakundaVito/direct_distribution_ca` as the repository for all app operations. The prior repository is retained as historical source; deployment uses the newly selected repository and main branch. The previously discussed Render workspace and Supabase organization are used for this app. A new Supabase project was quoted at $0/month; PayPal remains sandbox.

## Custom domain — 28 November 2026

The owner selected `directdistribution.vitaw.co.zw`. It is associated with Render service `srv-dc4g7956e07s73f5m0o0`. A Hostinger CNAME record named `directdistribution` points to `direct-distribution-ca.onrender.com`, TTL 300 seconds. No existing DNS records were changed. Google and Cloudflare public resolvers returned the new CNAME.

`NEXT_PUBLIC_SITE_URL` is set to `https://directdistribution.vitaw.co.zw` on Render. Render domain verification and automatic TLS issuance completed. HTTPS returned 200 for the homepage with certificate validation enabled. The Render address remains enabled. Commerce remains in preview mode.
