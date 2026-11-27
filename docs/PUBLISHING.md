# Publishing Direct Distribution

## Status on 27 November 2026

The app source has been pushed to https://github.com/TakundaVito/direct_distribution_ca on branch `main`. Render and Supabase connections have been verified with read-only account discovery. No hosting service or new Supabase project has been created yet.

Render lists “My Workspace”; the provider requires the user to explicitly choose it before provisioning. Supabase lists the “Vitaw Technologies” organization and one project belonging to a different application. That existing project has not been modified. The user has been asked to select the organization for a new Direct Distribution project.

PayPal remains in sandbox. No live financial transactions, DNS changes or paid resources have been initiated.

## Online review deployment

`render.preview.yaml` deploys the existing Next.js app on a single Render Free web service in catalog preview mode. It needs no database secrets, migrations or paid cron. Health checks use `/` because the database health endpoint correctly returns 503 when no database is connected.

The app automatically uses Render's `RENDER_EXTERNAL_URL` for canonical links and same-origin form checks when `NEXT_PUBLIC_SITE_URL` is not explicitly set. This avoids a hosted preview accidentally validating forms against localhost. An explicit custom domain remains supported.

This publishes a review version of the actual app: products, rental pages, bag, draft delivery form, account screens and read-only admin preview. It does not activate registration, persistent bookings, order placement or payment. Render's Free service can sleep when idle and is intended for preview, not a production shop. See [Render Free service guidance](https://render.com/docs/free) and [automatic environment variables](https://render.com/docs/environment-variables).

## Business deployment

Use `render.yaml` only after connecting the repository and Supabase project and configuring the required environment group. This blueprint includes paid web instances and a checkout-expiry cron; review the actual hosting charges before provisioning it.

Follow [commerce setup](COMMERCE_SETUP.md) to apply migrations, confirm stock/prices, configure Auth redirects, provision the owner, enforce TOTP, approve policies and shipping/tax rules, and test PayPal sandbox. Keep PayPal in sandbox. The existing Shopify domain has not been changed, and DNS cutover is a separate step after the hosted app is verified.

The app uses Node/Postgres server features. The available Sites hosting runtime is different, so this task preserves the agreed Render/Supabase stack instead of rewriting the app for another host merely to obtain a URL.

The Git source prerequisite is satisfied. Deployment is awaiting the explicit Render workspace and Supabase organization choices required by the connected providers.

The user selected `TakundaVito/direct_distribution_ca` as the repository for all app operations. The prior repository is retained as historical source; deployment uses the newly selected repository and main branch. The previously discussed Render workspace and Supabase organization are used for this app. A new Supabase project was quoted at $0/month; PayPal remains sandbox.
