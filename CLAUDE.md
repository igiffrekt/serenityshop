# Serenity Shop - Project CLAUDE.md

## Project Overview
Premium ecommerce site for handcrafted pet-themed products (statues, keychains, lamps).
Two product types:
1. **Fixed-price products** - Standard catalog items purchasable online via Stripe
2. **Custom handmade orders** - Customers upload pet reference photos via a form; these are unique, crafted-to-order pieces

## Tech Stack
- **Framework:** Next.js 14+ (App Router) with TypeScript
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL with Prisma ORM
- **Payments:** Stripe (Checkout + Products API)
- **Image Processing:** Sharp (resize to 1000px max width proportional, convert to WebP)
- **Deployment:** Vercel (target)

## Brand Identity (from Serenity_Brand.pdf)
- **Brand Name:** SERENITY SHOP
- **Font:** Montserrat Medium, wide letter-spacing (tracking 220/270)
- **Warm palette:** #f2e9dc (cream), #ecd7a7 (gold), #c7b591 (muted gold), #788361 (olive)
- **Cool palette:** #bcdecf (mint/primary), #84b7a7 (sage)
- **Logo color:** #bcdecf
- **Design feel:** Premium, serene, nature-inspired, clean whitespace

## Architecture Decisions
<!-- Teammates: append your decisions below this line -->

### Security & UX Decisions (The_Skeptic - 2026-02-08)

**File Upload Constraints:**
- Max file size: 10MB per image (enforce client-side AND server-side)
- Max images per custom order: 5
- Allowed types: JPEG, PNG, WebP, HEIC (validate via magic bytes, not just MIME type)
- Generate UUID filenames for storage - never use original filenames
- Strip EXIF metadata during processing (Sharp does this on WebP conversion)
- Set Sharp `limitInputPixels` to 100,000,000 and `concurrency(1)` in serverless

**Stripe Security Rules:**
- ALWAYS verify webhook signatures with `stripe.webhooks.constructEvent()`
- NEVER accept prices from the client - use Stripe Price IDs or server-side pricing
- Implement idempotency: check for duplicate webhook events before processing
- Set Checkout Session expiration to 30 minutes

**API Rate Limits (per IP):**
- Custom order form: 3/hour
- Image upload: 20/hour
- Checkout creation: 10/hour

**Accessibility - Color Contrast Warning:**
- Brand colors #bcdecf, #84b7a7, #788361 FAIL WCAG AA contrast on white backgrounds
- These colors are for decorative elements and backgrounds ONLY
- All text must use darker variants that pass 4.5:1 contrast ratio

**Image Processing Pipeline (per image, sequential):**
1. Validate magic bytes + file size
2. Read metadata (reject if dimensions > 10000x10000)
3. Resize to 1000px max width (proportional)
4. Convert to WebP (quality 80-85)
5. Store processed image, discard original

**Data Privacy:**
- Strip EXIF data from all uploads
- Retain custom order photos for 90 days post-completion, then delete
- Serve only processed images, never originals

### Team-Lead Approved Decisions (2026-02-08)

The following were proposed by The_Skeptic and approved by team-lead. These are FINAL.

| Decision | Approved Value | Binding On |
|----------|---------------|------------|
| Max images per custom order | 5 | Backend + Frontend |
| Max file size per image | 10MB server-side, with mandatory client-side compression | Backend + Frontend |
| Currency | USD-only for launch | Backend + Frontend |
| Photo retention | 90 days post-order-completion, then delete | Backend |
| Image serving format | WebP via Next.js `<Image>` component (auto fallback) | Frontend |
| Bot protection (minimum) | Honeypot fields on custom order form | Frontend + Backend |

### Backend Plan Review Findings (The_Skeptic - 2026-02-08)

**CRITICAL issues Backend_Dev must address during implementation:**
1. **Storage:** Do NOT use `public/uploads/` -- it is read-only on Vercel at runtime. Use Vercel Blob, S3, or R2.
2. **Magic bytes:** Add `file-type` npm package. Validate file content bytes, not just MIME type headers.
3. **Decompression bombs:** Set `sharp.cache(false)`, `sharp.concurrency(1)`, `limitInputPixels: 100_000_000`. Check metadata dimensions before processing (reject > 10000x10000).
4. **Admin auth:** All admin routes (product CRUD, order listing, status updates, uploads) MUST be authenticated.
5. **Rate limiting:** Required on all mutating endpoints (see rate limits above).
6. **Order model:** Add `Order` + `OrderItem` models to Prisma schema for payment tracking and webhook idempotency (`stripeCheckoutSessionId @unique`).
7. **Checkout validation:** Verify `priceId` exists in DB and belongs to an active product before creating Stripe session.
8. **originalName sanitization:** Strip HTML and truncate before storing in DB (stored XSS risk).

### Backend Architecture Decisions (Backend_Dev - 2026-02-08)

**Database Schema (Prisma):**
- 7 models: Category, Product, ProductImage, CustomOrder, CustomOrderImage, Order, OrderItem
- IDs: cuid() for all models (URL-safe, non-sequential)
- Prices stored in cents (Stripe convention)
- Products use slug-based URLs for SEO
- Order model tracks Stripe checkout sessions with `stripeCheckoutSessionId @unique` for webhook idempotency
- Cascade deletes on all image relations

**Prisma v7 Configuration:**
- `prisma.config.ts` at project root (Prisma v7 requirement - datasource URL moved out of schema.prisma)
- Uses `dotenv/config` for environment variable loading

**Image Processing Pipeline (src/lib/image-processing.ts):**
- Magic bytes validated via `file-type` npm package (not just MIME headers)
- Sharp configured: `cache(false)`, `concurrency(1)`, `limitInputPixels: 100_000_000`
- Dimensions checked before processing (reject > 10000x10000)
- Resize to 1000px max width (proportional), convert to WebP quality 82
- UUID filenames (crypto.randomUUID()), originals discarded
- Original filenames sanitized (HTML stripped, path separators removed, truncated to 255 chars)
- Currently stores to `public/uploads/` (local filesystem) - must swap to Vercel Blob/S3 for production deployment

**Stripe Integration:**
- Checkout Sessions with 30-minute expiration
- PriceId validation against DB before creating session (ensures active product)
- Webhook signature verification via `stripe.webhooks.constructEvent()`
- Idempotent webhook processing: Order model tracks session ID, skips already-PAID orders
- Order record created at checkout time (PENDING), updated to PAID via webhook

**API Routes (src/app/api/):**
- Products: GET (list with pagination/filtering), GET by slug, POST (create with images + Stripe sync), PUT, DELETE
- Categories: GET (list), POST (create)
- Custom Orders: POST (submit with images), GET (list), PATCH (update status)
- Checkout: POST (create Stripe session)
- Webhooks: POST /api/webhooks/stripe (signature-verified)
- Upload: POST (standalone image upload)
- All inputs validated with Zod schemas (src/lib/validation.ts)

**Admin Authentication (src/lib/admin-auth.ts):**
- API key auth via `x-api-key` header checked against `ADMIN_API_KEY` env var
- Applied to all admin-only routes: POST/PUT/DELETE products, POST categories, GET/PATCH custom-orders, POST upload
- Public routes remain unauthenticated: GET products, GET products/[slug], GET categories, POST custom-orders, POST checkout
- Returns 401 Unauthorized if key is missing or incorrect
- Upgrade path: replace with NextAuth.js or Clerk for proper user-based auth

**Security Headers (next.config.mjs):**
- CSP with Stripe domains whitelisted (js.stripe.com, api.stripe.com, hooks.stripe.com)
- X-Content-Type-Options: nosniff, X-Frame-Options: DENY, HSTS, Referrer-Policy, Permissions-Policy

**Custom Order Deduplication:**
- Identical submissions (same email + description) within 60 seconds return existing order instead of creating duplicate

**Route Configuration:**
- `maxDuration: 60` on upload-heavy routes (products POST, custom-orders POST, upload POST) for Vercel serverless

**Not Yet Implemented (documented TODOs):**
- API rate limiting (documented limits in CLAUDE.md but not enforced)
- Swap local filesystem storage to Vercel Blob/S3 for production
- Honeypot fields on custom order form (per team-lead approved decisions)
- 90-day photo retention cleanup job

### Frontend Architecture Decisions (Frontend_Dev - 2026-02-08)

**WCAG AA Accessible Color System:**
- Brand colors (#bcdecf, #84b7a7, #788361, #ecd7a7, #c7b591) are DECORATIVE ONLY (backgrounds, borders, fills)
- Accessible text colors defined in Tailwind config:
  - `text-primary` (#3d4a2e) - ~7.5:1 on cream - headings, primary text
  - `text-secondary` (#5a6344) - ~5.2:1 on cream - body text
  - `text-muted` (#6b7055) - ~4.5:1 on cream - captions, helper text
  - `text-on-mint` (#2d3b26) - ~9:1 on mint - button text on mint backgrounds
- No brand color is ever used as a text color

**Typography:**
- Montserrat loaded via `next/font/google` (weights 400, 500, 600)
- CSS variable `--font-montserrat` consumed by Tailwind `font-brand` utility
- Letter spacing: `tracking-brand` (0.22em) for headings, `tracking-brand-wide` (0.27em) for logo

**Component Architecture:**
- All UI components built from scratch (no shadcn, MUI, or component library)
- Components organized: `ui/` (primitives), `layout/` (Navbar, Footer), `products/`, `cart/`, `home/`, `custom-order/`
- Server components by default; `"use client"` only where interactivity needed (cart, forms, image gallery, nav toggle)

**Cart State Management:**
- React Context + useReducer, persisted to localStorage with schema versioning (CART_VERSION)
- SSR-safe: hydrates from localStorage on client mount only
- Version check on hydration: clears stale cart data on schema mismatch
- `refreshCart()` re-fetches product data from API on cart page mount to detect stale prices or removed products
- Checkout POST sends `{ items: [{ productId, quantity }] }` only - server looks up prices from DB (never trusts client prices)

**Client-Side File Validation (`lib/file-validation.ts`):**
- Magic byte validation (JPEG: FF D8 FF, PNG: 89 50 4E 47, WebP: RIFF...WEBP, HEIC: ftyp at offset 4)
- File size check: 10MB max per file
- File count check: 5 files max
- Defense-in-depth: client catches obvious issues early, server re-validates independently

**Client-Side Image Processing (`lib/image-processing-client.ts`):**
- **HEIC conversion:** Uses `heic2any` npm package to convert HEIC (iPhone default) to JPEG client-side before upload
- **Mandatory compression:** All images resized to max 2000px width via canvas, output as JPEG quality 0.85
- Pipeline: detect HEIC (magic bytes) -> convert to JPEG -> compress via canvas -> validate size -> upload
- Phone photos (8-15MB) reduced to well under 10MB server limit after compression
- Processing spinner shown in drop zone during conversion/compression

**Image Upload UX:**
- Drag-and-drop zone with file picker fallback
- Processing state with spinner while HEIC conversion + compression runs
- Instant preview thumbnails via `URL.createObjectURL()` tracked in a ref Map
- Blob URLs revoked immediately on individual file remove AND on component unmount (prevents memory leaks)
- Each thumbnail shows filename, compressed size, remove button
- aria-live region announces file add/remove and processing status for screen readers
- Keyboard accessible (Enter/Space to open picker)
- Drop zone disabled during processing to prevent double-submission

**Rate Limit UX:**
- API wrapper handles 429 responses by parsing `Retry-After` header
- User-friendly messages per context (form submission, checkout)
- No automatic retry - user must explicitly retry

**Pages (Next.js App Router):**
- `/` - Homepage (Hero, FeaturedProducts, HowItWorks)
- `/products` - Catalog with category filter pills (URL search params for bookmarkable URLs)
- `/products/[slug]` - Product detail with image gallery, breadcrumbs, related products
- `/custom-order` - Custom order form with drag-and-drop image upload
- `/cart` - Cart with quantity steppers (disabled at min 1 / max 10), refreshCart on mount with stale-price warnings, checkout redirect
- `/checkout/success` - Post-payment confirmation: verifies Stripe session via `/api/checkout/session`, displays masked email, clears cart only on confirmed payment
- `/checkout/cancel` - Checkout cancelled state
- `/api/checkout/session` - GET: verifies Stripe checkout session by ID, returns payment status + masked email (never exposes raw session data)

**Route Conflict Fix:**
- Merged Backend_Dev's `/api/products/[id]` (PUT/DELETE) into `/api/products/[slug]` route file
- Next.js doesn't allow two different dynamic param names at the same route level
- GET looks up by slug, PUT/DELETE look up by ID using the same `[slug]` param

**Dependencies Added:**
- `clsx` + `tailwind-merge` (className utilities)
- `lucide-react` (icons)
- `react-hook-form` (custom order form)
- `@stripe/stripe-js` (Stripe client SDK)
- `heic2any` (HEIC to JPEG conversion client-side)

## Key Requirements
- Responsive, mobile-first design
- Fixed-price product catalog with Stripe checkout
- Custom order form with multi-image upload (pet reference photos)
- Image processing pipeline: resize 1000px max-width (proportional), convert to WebP
- Product categories: Statues, Keychains, Lamps (and potentially more)
- Admin-friendly (order notifications, custom order management)
- Accessible (WCAG 2.1 AA)
- SEO optimized (SSR/SSG where appropriate)

## Team Rules
1. Backend_Dev and Frontend_Dev MUST get plan approval before writing code
2. The_Skeptic reviews plans and docs only - NO code writing
3. ALL teammates must update this CLAUDE.md with their architectural decisions
4. Use conventional commits
