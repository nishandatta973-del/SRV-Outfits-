# SRV. OUTFITS — branded website project

**Brand:** SRV. OUTFITS  
**Tagline:** Blessed by God, Crafted with Quality.  
**Customer care:** 01827668175

The supplied gold-on-black logo is stored in the repository as `srv-outfits-logo.webp` and displayed from the GitHub raw image URL. The product catalogue starts empty: no sample products, images or reviews are inserted.

## Included in this project
- Responsive black-and-gold storefront.
- Supplied SRV. OUTFITS logo.
- Search and Men's / Women's category filters.
- Google OAuth owner sign-in entry point (requires your Google/Supabase setup).
- Protected owner/admin product add and delete panel.
- Owner-only logo replacement from the dashboard (uploads to Supabase Storage and updates the storefront logo).
- Product name, category, description, price, image URL and owner-defined colour list.
- Customer order-request checkout with name, phone, address and quantity.
- Database-protected order records with catalogue price validation.
- Owner order management with pending, confirmed, processing, shipped, delivered and cancelled statuses.
- SEO metadata, `robots.txt` and `sitemap.xml` routes for Google Search Console.

## Important: not yet a live, complete shopping service
This project is connected to the SRV. OUTFITS Netlify site and Supabase project. The current production URL is https://srv-outfits.netlify.app. GitHub contains the latest source, but Netlify currently has no deployment credits available, so newer commits may not appear on the live site until free credits become available again. The current code supports product browsing, category filters, product search, WhatsApp enquiry links, owner product management, customer account listing, and store contact settings. A basic database-backed order-request form and owner order-management screen are now included in the source. They will not work until the new orders SQL section is run in Supabase and the updated site is deployed. Order requests are not automatically confirmed; the store must contact the customer to confirm availability and delivery charges. The project does **not** implement online payments, automatic delivery-fee collection, courier API integration, doorstep rejection/return processing, verified customer photo reviews and moderation, or Facebook/Instagram order integration. Do not accept online payments through this site.

## Run the site
1. Install Node.js 20 or newer.
2. Create a Supabase project at https://supabase.com.
3. Run `supabase/schema.sql` in the Supabase SQL Editor for a fresh setup. For the existing live project, run only the new section beginning `-- Customer order requests` through the order trigger at the end of the file; do not rerun the earlier non-idempotent policies.
4. Copy `.env.example` to `.env.local` and add your Supabase Project URL, anon key and eventual production URL.
5. Enable Google provider in Supabase Authentication and configure Google OAuth credentials and redirect URLs.
6. Run `npm install`, then `npm run dev`.
7. Open `http://localhost:3000`.

## Give owner access
1. Sign in once using the Google account that should own the store.
2. In Supabase SQL Editor, run the owner promotion SQL comments at the bottom of `supabase/schema.sql`, replacing `YOUR_GOOGLE_EMAIL`.
3. Repeat for the second trusted co-owner with role `admin`.
4. Do not expose a Supabase service-role key in browser code. Customers must never be allowed to assign themselves an owner/admin role.

## Publish it and add it to Google
A website cannot be added to Google Search until it has a public, working URL on a domain you control.

1. Create a hosting account (for example, Vercel) and deploy this project from a Git repository.
2. Add the environment variables from `.env.local` to the hosting project's settings.
3. Connect a domain you own and enable HTTPS.
4. Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS domain and redeploy.
5. Open Google Search Console: https://search.google.com/search-console
6. Add a Domain property and verify it using the DNS TXT record Google gives you at your domain registrar.
7. Submit `https://YOUR-DOMAIN/sitemap.xml` and use URL Inspection to request indexing of the homepage.

Google Search indexing is not instant and does not guarantee a particular search ranking. Google Search Console submission is separate from enabling Google Account sign-in.

## Information still needed before public launch
- A domain name that you own.
- Hosting account under your control.
- Supabase project and Google OAuth setup.
- Your approved product photos and exact delivery zones/charges.
- Courier partner and payment method for collecting delivery charges in advance.
- Facebook Page / Meta Business setup if you want Meta order integration.

## Store policy to configure and show customers
- Delivery fee is paid in advance and is non-refundable.
- The product price is collected by cash on delivery when the customer accepts the item.
- Customer may inspect the item at delivery and reject it.
- If rejected, the customer pays the return courier charge; product price is not collected.
- For areas outside local delivery coverage, use a courier service and show the exact charges and process before order confirmation.
