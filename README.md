# SRV. OUTFITS

**Tagline:** Blessed by God, Crafted with Quality.  
**Customer care:** 01827668175  
**Production URL:** https://srv-outfits.netlify.app

The repository contains the latest source for the SRV. OUTFITS storefront and owner dashboard. The catalogue intentionally starts empty; add only real products, accurate measurements, and approved photos.

## Storefront features in source
- Responsive storefront, brand logo, category filters and product search.
- Product colour labels/swatches and multi-image gallery with image zoom.
- Owner-entered size chart, fit notes, fabric details, wash-care instructions and model sizing notes.
- Optional product video URL and related products from the same category.
- Owner-configured sale prices with an end-time countdown.
- Cart and wishlist saved in the visitor's browser. Customers can submit multiple cart items together; each item is recorded as an order line with its own tracking code.
- Customer product reviews and 1–5 star ratings. Reviews remain hidden until approved by the owner.
- Order request form, promo code entry, database-side sale/coupon calculation and order tracking by tracking code plus phone number.
- Newsletter signup, WhatsApp contact, customer-care details and a basic returns/exchange contact section.
- SEO metadata, robots and sitemap routes.

## Owner dashboard features in source
- Google sign-in and owner/admin access check.
- Add, hide, publish and delete products; upload multiple product photos directly from a phone or computer to the public product-image bucket.
- Enter real size measurements, fabric composition, fit notes, care instructions and model sizing notes before publishing.
- Enter product size/fabric/care/model/video/image-gallery details and sale prices.
- View customer accounts and order requests; update order statuses.
- Approve, hide and delete customer reviews.
- Create, enable and disable percentage or fixed-amount promo codes.
- Update store name and customer-care contact details.

## Required Supabase SQL
The existing SRV. OUTFITS project already has the base schema, orders setup and newsletter setup. Do not rerun the old non-idempotent `schema.sql` policies on the existing database.

Run these standalone SQL files in Supabase SQL Editor if not already completed:
1. `newsletter_setup.sql` — newsletter subscriber table.
2. `orders_setup.sql` — order requests and owner order management.
3. `reviews_setup.sql` — customer reviews and moderation.
4. `store_extras_setup.sql` — product detail/gallery columns, sale prices, promo codes, order tracking code and secure order total calculation.

The latest storefront and admin code expects the columns and functions from `store_extras_setup.sql`. Run it before using product detail fields, promo codes or order tracking. The existing database check showed that the products and orders tables exist, but the promo-code table and the three order RPC functions were missing.

## Setup and deployment notes
- Netlify production site: https://srv-outfits.netlify.app
- GitHub repository: https://github.com/nishandatta973-del/SRV-Outfits-
- Supabase project ref: `jxrrutnapynkqiqklmas`
- Environment variables already configured in Netlify: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Keep the Supabase service-role key private; never place it in browser code or share it in chat.
- Netlify previously showed the Free team's deployment credits as exhausted. Commits to GitHub do not automatically mean the live site has updated. Verify a successful production deploy before announcing new features publicly.
- Do not upgrade to a paid plan just to follow these instructions. Wait for free credits to reset if staying with Netlify.

## Current operating limits and owner tasks
- **Payments are Cash on Delivery (COD) only.** The website does not collect online payments; an order is a request until the store contacts the customer and confirms availability and delivery charges.
- Courier booking, live shipment updates and automatic delivery-fee calculation are not integrated. The store must arrange delivery and confirm the charge manually.
- The storefront displays the COD refusal and later return/exchange policy. The store should make sure the delivery team follows that policy consistently.
- Product measurements, fabric composition, model information, photos, videos and sale details must be entered accurately by the store owner. Do not invent product details or customer reviews.
- Multi-item cart checkout uses the `submit_store_cart` RPC added in `store_extras_setup.sql`; each cart line receives its own tracking code.

## Local development
1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env.local` and set the Supabase project URL and anon key.
3. Install packages with `npm install`.
4. Start with `npm run dev`.
5. Open `http://localhost:3000`.

Google Search Console indexing requires a public working website and a domain controlled by the store owner. Submitting a sitemap does not guarantee ranking or immediate indexing.
