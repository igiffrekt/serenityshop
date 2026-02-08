# Skeptic Initial Review - Serenity Shop

**Reviewer:** The_Skeptic (Security & UX Devil's Advocate)
**Date:** 2026-02-08
**Status:** Initial review (pre-implementation)

Priority levels: **CRITICAL** (must fix before launch) | **WARNING** (should fix, risk if ignored) | **SUGGESTION** (nice to have, improves quality)

---

## 1. FILE UPLOAD SECURITY

### CRITICAL: File Type Validation Must Be Server-Side

Client-side MIME type checks are trivially bypassed. The backend MUST:

- Validate file magic bytes (file signature), not just the `Content-Type` header or file extension.
- Allowlist only: `image/jpeg`, `image/png`, `image/webp`, `image/heic` (for iPhone photos).
- Reject everything else, including SVG (scriptable XML - XSS vector), GIF (can contain polyglot payloads), BMP, TIFF.
- Use a library like `file-type` (npm) that reads magic bytes from the buffer.

**Why:** An attacker can rename `malware.exe` to `cute_dog.jpg` and set the MIME type header to `image/jpeg`. Without magic byte validation, the server accepts it.

### CRITICAL: File Size Limits (Client + Server)

- **Client-side:** Reject files > 10MB before upload starts. This prevents wasted bandwidth and improves UX.
- **Server-side:** Enforce a hard 10MB limit per file in the API route. Do NOT rely on client enforcement alone.
- **Total request body limit:** Set `bodyParser.sizeLimit` in Next.js API config (e.g., `50mb` max for multi-file uploads).
- **Per-request file count:** Maximum 5 files per custom order submission. More than this is abuse or confusion.

**Why:** A 500MB file upload with no limit can exhaust server memory, fill disk, or cause a denial-of-service on Vercel's serverless functions (which have memory limits).

### CRITICAL: Path Traversal Prevention

- Uploaded filenames MUST be sanitized. Never use the original filename for storage.
- Generate UUIDs for stored files: `${uuidv4()}.webp`
- Strip or reject filenames containing: `..`, `/`, `\`, null bytes (`%00`).

**Why:** A filename like `../../../etc/passwd.jpg` could be used to write outside the intended upload directory if the original filename is used in the storage path.

### WARNING: Decompression Bomb / Image Bomb Protection

- Before passing to Sharp for processing, check image dimensions using Sharp's `metadata()` method.
- Reject images with dimensions > 10000x10000 pixels.
- Set Sharp's `limitInputPixels` option (e.g., `100_000_000` pixels = 100MP).
- Set a processing timeout (e.g., 30 seconds per image).

**Why:** A small 50KB file can decompress to a 1GB+ image in memory (e.g., a PNG with enormous dimensions but solid color). This can crash the serverless function.

### WARNING: Polyglot File Detection

- Even after magic byte validation, run the file through Sharp immediately. If Sharp throws on processing, reject the file.
- Do NOT serve original uploaded files to users. Always serve the processed WebP output.

**Why:** Polyglot files are valid images that also contain embedded scripts or executables. Processing through Sharp strips non-image data.

### SUGGESTION: Virus/Malware Scanning

- For a small shop, ClamAV or a cloud scanning service may be overkill.
- The Sharp processing pipeline effectively sanitizes images by re-encoding.
- Document that we rely on re-encoding as our sanitization strategy.

---

## 2. STRIPE INTEGRATION SECURITY

### CRITICAL: Webhook Signature Verification

- Every Stripe webhook endpoint MUST verify the `Stripe-Signature` header using `stripe.webhooks.constructEvent()`.
- Use the webhook signing secret from Stripe dashboard (NOT the API key).
- Return 400 immediately if signature verification fails.
- Log failed verification attempts for monitoring.

**Why:** Without signature verification, anyone can POST fake webhook events to your endpoint, potentially marking orders as paid when they are not.

### CRITICAL: Price Tampering Prevention

- NEVER accept prices from the client. The checkout session must be created server-side using prices stored in Stripe Products/Prices or in the database.
- For fixed-price products: use Stripe Price IDs, never pass amounts from the frontend.
- For custom orders: price is determined after artisan review, not at form submission time.

**Why:** A user can modify the price in the request body. If the server uses client-provided prices to create a Checkout Session, the attacker pays $0.01 for a $200 statue.

### CRITICAL: Idempotency for Payment Processing

- Use Stripe's built-in idempotency keys when creating checkout sessions.
- On webhook receipt, check if the order has already been fulfilled before processing.
- Store a `stripePaymentIntentId` or `stripeCheckoutSessionId` on the order record and check for duplicates.

**Why:** Stripe may send the same webhook event multiple times. Without idempotency, a customer could be charged twice or an order fulfilled twice.

### WARNING: Checkout Session Expiration

- Set `expires_at` on Checkout Sessions (Stripe default is 24 hours, consider 30 minutes).
- After expiration, associated cart/order should be released.

### WARNING: Stripe API Key Management

- `STRIPE_SECRET_KEY` must be in environment variables only, never in client code.
- `STRIPE_PUBLISHABLE_KEY` is safe for client-side but should still be in `.env.local`.
- `STRIPE_WEBHOOK_SECRET` must be server-side only.
- Verify `.gitignore` includes `.env*` patterns.

### SUGGESTION: Test Mode vs Live Mode

- Ensure the deployment pipeline uses test keys for staging and live keys for production.
- Add a visual indicator in dev/staging that says "TEST MODE".

---

## 3. IMAGE PROCESSING PIPELINE

### CRITICAL: Sharp Memory Limits in Serverless

- Vercel serverless functions default to 1024MB memory, 10-second timeout (hobby) or 60-second (pro).
- Sharp processing of a large image can use 200-500MB+ of memory.
- Process ONE image at a time per serverless invocation. Do NOT process multiple images concurrently in the same function.
- Set `sharp.cache(false)` and `sharp.concurrency(1)` in serverless contexts.

**Why:** Processing 5 large images concurrently in a single serverless function will exceed memory limits and crash.

### WARNING: Processing Strategy

Recommended pipeline per image:
1. Receive upload
2. Validate magic bytes + file size
3. Read metadata (dimensions check)
4. Resize to 1000px max width (proportional)
5. Convert to WebP (quality 80-85)
6. Store processed image (NOT the original)
7. Delete original from temp storage

Each step should have error handling. If any step fails, the entire upload for that file is rejected with a clear error message.

### WARNING: Storage Strategy

- Where are processed images stored? Options:
  - Vercel Blob Storage (simplest for Vercel deployment)
  - AWS S3 / Cloudflare R2 (more control)
  - Local filesystem (NOT viable on Vercel - ephemeral)
- Processed images must be served from a CDN with proper cache headers.
- Original uploads should NOT be stored long-term. Process and discard.

### SUGGESTION: Image Processing Queue

- For custom orders with 3-5 images, consider processing asynchronously.
- Upload to temp storage immediately, return success to user, process in background.
- This avoids timeouts on slower connections.

---

## 4. FORM SUBMISSION & ABUSE PREVENTION

### CRITICAL: Rate Limiting on All API Routes

- Custom order form: max 3 submissions per IP per hour.
- Image upload endpoint: max 20 uploads per IP per hour.
- Checkout creation: max 10 per IP per hour.
- Contact form (if any): max 5 per IP per hour.
- Use a library like `rate-limiter-flexible` or Vercel's edge middleware with KV store.

**Why:** Without rate limiting, bots can spam the custom order form with garbage submissions, fill storage with junk uploads, or create thousands of abandoned checkout sessions.

### WARNING: CAPTCHA / Bot Protection

- The custom order form SHOULD have invisible reCAPTCHA or Cloudflare Turnstile.
- Do NOT use traditional CAPTCHAs (bad UX, accessibility nightmare).
- At minimum: honeypot fields (hidden form fields that bots fill but humans do not).

### WARNING: Input Validation & Sanitization

- All text fields (name, email, description) must be validated and sanitized server-side.
- Email: validate format, consider verification email before processing custom orders.
- Description: max 2000 characters, strip HTML tags, sanitize for XSS.
- Name: max 100 characters, allow Unicode (international customers), strip HTML.
- Phone (if collected): validate format loosely, strip non-numeric except +.

### SUGGESTION: Duplicate Submission Prevention

- Disable the submit button after click and show a spinner.
- Server-side: deduplicate by (email + description hash) within a 5-minute window.
- Return the existing order instead of creating a duplicate.

---

## 5. SECURITY HEADERS & CONFIGURATION

### CRITICAL: Content Security Policy (CSP)

Next.js `next.config.js` must set security headers:

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com;
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob: https://*.stripe.com;
  frame-src https://js.stripe.com https://hooks.stripe.com;
  connect-src 'self' https://api.stripe.com;
  font-src 'self' https://fonts.gstatic.com;
```

Note: `unsafe-inline` for scripts is needed for Next.js inline scripts. `unsafe-eval` may be needed in dev mode only.

### WARNING: Additional Security Headers

```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 0 (deprecated, CSP replaces it)
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
```

### WARNING: CORS Configuration

- API routes should NOT set `Access-Control-Allow-Origin: *`.
- Only allow the specific domain(s) the frontend runs on.
- Stripe webhooks do not need CORS (server-to-server).

---

## 6. UX CRITIQUE

### CRITICAL: Custom Order Upload Flow

The custom order form is the most complex user interaction. Key concerns:

**Problem:** Non-technical users may not understand what "reference photos" means.
- **Fix:** Add an example/illustration showing what good reference photos look like (clear, well-lit, multiple angles of the pet).
- Show 2-3 example photos with captions like "Front view", "Side view", "Close-up of face".

**Problem:** Mobile users will want to use their camera directly.
- **Fix:** Use `accept="image/*"` with `capture="environment"` option on the file input to offer camera access on mobile.
- Also allow gallery selection (do not force camera-only).

**Problem:** No feedback during upload/processing.
- **Fix:** Show per-file upload progress bars. Show a processing spinner after upload completes. Show thumbnail previews of uploaded images.

### CRITICAL: Error Recovery in Upload Flow

- If 1 of 5 images fails to upload, what happens to the other 4? They should NOT be lost.
- Allow retry of individual failed uploads.
- Show clear error messages: "Image too large (max 10MB)" not "Error 413".
- Network disconnection during upload should allow resume or retry without re-selecting files.

### WARNING: Checkout Flow Friction

- Stripe Checkout is a redirect flow. Users leave the site to pay.
- Add clear messaging: "You will be redirected to our secure payment page."
- After payment: success page should confirm the order with details, provide an order number.
- After payment failure: clear message with retry option, do NOT lose the cart.

### WARNING: Loading States

- Product catalog: show skeleton cards while loading (not a blank page).
- Image upload: show file name + progress bar per file.
- Image processing: show "Optimizing your photos..." message.
- Checkout redirect: show "Redirecting to secure checkout..." overlay.
- Custom order submission: show "Submitting your order..." with a spinner.

### WARNING: Mobile-Specific UX

- Image thumbnails in the upload preview must be large enough to verify on mobile (min 80x80px).
- Form fields must be large enough for touch (min 44px tap target per WCAG).
- The "Remove image" button on upload previews must be easy to tap (not a tiny X).
- Test the upload flow on actual mobile devices, not just browser devtools.

### SUGGESTION: Progressive Enhancement for Image Upload

- Modern approach: drag-and-drop zone with click-to-browse fallback.
- Show file previews using `URL.createObjectURL()` before upload.
- Allow reordering of images (first image = primary reference).
- Consider client-side compression before upload (e.g., `browser-image-compression` library) to reduce upload time on mobile.

---

## 7. EDGE CASES

### CRITICAL: File Count Limits

- **Decision needed:** What is the maximum number of images per custom order?
- **Recommendation:** 5 images. More than enough for reference photos. Display count: "3 of 5 photos uploaded".
- Enforce on client (disable add button after 5) AND on server (reject requests with > 5 files).

### CRITICAL: What Happens on Double Submit?

- User clicks "Submit Order" twice quickly.
- **Client fix:** Disable button on first click, show loading state.
- **Server fix:** Idempotency key (hash of email + timestamp window + description). Return existing order if duplicate detected within 60 seconds.

### WARNING: Browser Compatibility - WebP

- WebP is supported in all modern browsers (Chrome, Firefox, Safari 14+, Edge).
- For the served product images, use `<picture>` element with WebP + JPEG/PNG fallback.
- For uploaded images that get converted to WebP on the server, this is a non-issue (users never download their uploads).
- **Decision needed:** Do we serve product catalog images as WebP-only or with fallbacks?
- **Recommendation:** WebP with JPEG fallback via `<picture>` or Next.js `<Image>` component (handles this automatically).

### WARNING: Stripe Webhook Delays

- Stripe webhooks can be delayed by minutes to hours during outages.
- Do NOT show the order confirmation page only after webhook receipt. Show it after redirect from Checkout with `session_id` query param.
- Use `checkout.session.completed` webhook to update order status in background.
- Implement a reconciliation job: if a checkout session is completed (query Stripe API) but no webhook was received within 1 hour, process the order anyway.

### WARNING: International Customers

- **Currency:** Stripe can handle multi-currency, but for a small shop, USD-only is fine initially. Display "Prices in USD" clearly.
- **Shipping:** Custom handmade items may have shipping restrictions. Clarify on the site: "Currently shipping to [countries]."
- **Language:** English-only is acceptable for launch. Ensure Unicode support in all form fields for international names.

### WARNING: Large Image Dimensions from Modern Phones

- iPhone 15 Pro shoots 48MP images (8064x6048px) at 10-15MB.
- Samsung Galaxy S24 Ultra shoots 200MP images at 25-50MB.
- The 10MB client limit may reject legitimate phone photos.
- **Recommendation:** Client-side compression before upload. Resize to max 2000px on client, then server resizes to 1000px. This keeps uploads under 2MB typically.

### SUGGESTION: HEIC Support

- iPhones shoot in HEIC format by default.
- Sharp supports HEIC if `libvips` is compiled with HEIF support.
- Vercel's Sharp installation may or may not include HEIF.
- **Test this in deployment.** If HEIC is not supported, add client-side conversion or instruct users to change their camera settings (bad UX).
- Alternative: use `heic-convert` npm package as a preprocessing step.

### SUGGESTION: Order Status Tracking

- After custom order submission, how does the customer know the status?
- Minimum: email confirmation with order number.
- Better: order status page with tracking (Submitted -> In Review -> In Progress -> Completed -> Shipped).
- This is not launch-critical but significantly improves customer trust.

---

## 8. ACCESSIBILITY (WCAG 2.1 AA)

### WARNING: Form Accessibility

- All form inputs MUST have associated `<label>` elements (not just placeholder text).
- Error messages must be associated with their fields via `aria-describedby`.
- The file upload area must be keyboard-accessible (Enter/Space to open file picker).
- Upload progress must be announced to screen readers (`aria-live="polite"`).
- Focus management: after form submission, focus should move to the success/error message.

### WARNING: Color Contrast

- The brand palette is light/muted. Verify all text meets 4.5:1 contrast ratio (AA).
- Particularly check: #bcdecf (mint) on white background - this WILL FAIL contrast.
- #788361 (olive) on white: ~3.7:1 - FAILS AA for normal text, passes for large text only.
- #84b7a7 (sage) on white: ~2.8:1 - FAILS.
- **Action required:** These brand colors can be used for decorative elements but NOT for text on light backgrounds. Use darker variants for text.

### WARNING: Image Alt Text

- Product images need descriptive alt text (not "product-1.jpg").
- Uploaded pet photos in admin view: alt="Customer reference photo for order #123".
- Decorative images: use `alt=""` and `aria-hidden="true"`.

### SUGGESTION: Skip Navigation

- Add a "Skip to main content" link for keyboard users.
- Standard ecommerce accessibility requirement.

---

## 9. DATA PRIVACY

### WARNING: Uploaded Photos Are Personal Data

- Pet photos may contain faces of people, location metadata (EXIF GPS).
- **Strip EXIF data** during image processing (Sharp does this by default when converting to WebP, but verify).
- Define a data retention policy: how long are custom order photos kept?
- **Recommendation:** Keep photos for 90 days after order completion, then delete.
- Privacy policy must mention photo uploads, storage, and retention.

### SUGGESTION: GDPR Considerations

- If serving EU customers: cookie consent banner, privacy policy, right to deletion.
- Stripe handles PCI compliance for payment data, but you still need a privacy policy.

---

## Summary of Decisions Needed

| # | Decision | Recommended Value | Priority |
|---|----------|-------------------|----------|
| 1 | Max file size per image | 10MB (with client-side compression) | CRITICAL |
| 2 | Max images per custom order | 5 | CRITICAL |
| 3 | Allowed image types | JPEG, PNG, WebP, HEIC | CRITICAL |
| 4 | Image storage backend | Vercel Blob or S3/R2 | CRITICAL |
| 5 | Rate limiting strategy | Per-IP with rate-limiter-flexible | CRITICAL |
| 6 | Bot protection method | Honeypot + optional Turnstile | WARNING |
| 7 | WebP fallback strategy | Next.js Image component handles it | WARNING |
| 8 | Currency support | USD-only for launch | WARNING |
| 9 | Shipping regions | Define and display clearly | WARNING |
| 10 | Photo retention period | 90 days post-completion | WARNING |
| 11 | Client-side compression | Yes, before upload | SUGGESTION |
| 12 | Order status tracking | Email confirmation minimum | SUGGESTION |

---

## 10. BACKEND PLAN REVIEW (2026-02-08)

**Plan reviewed:** Backend Implementation Plan (`stateful-hatching-ladybug-agent-a11381b.md`)

### Overall Assessment

The plan is well-structured with good foundations (Zod validation, cuid() IDs, Prisma parameterized queries, Stripe webhook signature verification). However, there are several security gaps and architectural issues that need to be addressed before or during implementation.

---

### CRITICAL: `public/uploads/` Storage Is Fatally Flawed on Vercel

**The plan stores images in `public/uploads/products/` and `public/uploads/custom-orders/`.**

This will NOT work on Vercel. Vercel serverless functions use a read-only filesystem except for `/tmp`. The `public/` directory is deployed as static assets at build time and cannot be written to at runtime.

**Even for local development**, storing user-uploaded content in `public/` has problems:
- Files in `public/` are served directly by Next.js with no access control.
- Directory listing could expose all uploaded files if not configured properly.
- `public/` is typically committed to git -- uploaded images would pollute the repo.

**Required fix:** Use one of:
1. **Vercel Blob Storage** (simplest for Vercel) -- `@vercel/blob` package, returns CDN URLs
2. **AWS S3 or Cloudflare R2** -- more control, presigned URLs for upload
3. **Uploadthing** -- developer-friendly wrapper around S3

This is a fundamental architectural decision that affects every image-related route. It must be decided before implementation begins.

---

### CRITICAL: No Magic Byte Validation in Image Processing

The plan says:
> "Accepted MIME types: `image/jpeg`, `image/png`, `image/webp`"

MIME type checking alone is insufficient. The `Content-Type` header in a `FormData` upload is set by the browser based on the file extension. An attacker can trivially spoof this.

**Required fix:** After receiving the buffer, validate the actual file content:
```
// Pseudocode -- Backend_Dev to implement
import { fileTypeFromBuffer } from 'file-type';
const type = await fileTypeFromBuffer(buffer);
if (!type || !['image/jpeg', 'image/png', 'image/webp'].includes(type.mime)) {
  return Response.json({ error: 'Invalid file type' }, { status: 400 });
}
```

Add `file-type` to the dependency list.

---

### CRITICAL: No Decompression Bomb Protection

The `processImage` pseudocode goes directly from buffer to Sharp resize with no dimension checks:

```typescript
await sharp(buffer)
  .resize({ width: 1000, withoutEnlargement: true })
  .webp({ quality: 80 })
  .toFile(outputPath);
```

A 50KB PNG can decompress to 1GB+ in memory (solid-color image with massive dimensions). Sharp will attempt to allocate this memory and crash the serverless function.

**Required fix:** Add to `image-processing.ts`:
```
// Pseudocode -- Backend_Dev to implement
sharp.cache(false);
sharp.concurrency(1);

const metadata = await sharp(buffer, { limitInput: 100_000_000 }).metadata();
if (!metadata.width || !metadata.height) throw new Error('Invalid image');
if (metadata.width > 10000 || metadata.height > 10000) throw new Error('Image dimensions too large');
```

The `limitInput` pixel limit (100MP) is a safeguard. The dimension check (10000x10000) catches intentionally oversized images before full decode.

---

### CRITICAL: Admin Routes Have No Authentication

The plan exposes these routes with NO authentication mentioned:
- `POST /api/products` -- Create product (admin only)
- `PUT /api/products/[id]` -- Update product (admin only)
- `DELETE /api/products/[id]` -- Delete product (admin only)
- `GET /api/custom-orders` -- List all custom orders (admin only)
- `PATCH /api/custom-orders/[id]` -- Update order status (admin only)
- `POST /api/categories` -- Create category (admin only)
- `POST /api/upload` -- Upload images (admin only)

Without authentication, anyone can:
- Create/modify/delete products and set arbitrary prices
- View all customer custom orders (PII: names, emails, pet photos)
- Change order statuses
- Upload arbitrary files

**Required fix:** Implement authentication for admin routes. Options:
1. **NextAuth.js** with a single admin user (simplest)
2. **Clerk** (managed auth, fast to implement)
3. **Simple API key** in an `Authorization` header (minimum viable, not great long-term)

At absolute minimum, protect admin routes with a shared secret in an environment variable that must be sent as a Bearer token. This is not ideal but prevents trivial exploitation.

---

### CRITICAL: No Rate Limiting in Plan

The plan mentions no rate limiting on any endpoint. The most abusable endpoints:

| Endpoint | Risk without rate limit |
|---|---|
| `POST /api/custom-orders` | Bot spam -- fills DB with junk orders, fills storage with junk images |
| `POST /api/upload` | Storage exhaustion -- attacker uploads thousands of images |
| `POST /api/checkout` | Stripe rate limit abuse -- creates thousands of checkout sessions |
| `POST /api/products` | (If unauthed) Catalog pollution |

**Required fix:** Add rate limiting middleware. For Vercel, use edge middleware with an in-memory store (acceptable for single-region) or Vercel KV / Upstash Redis for distributed rate limiting.

Recommended limits per IP:
- `POST /api/custom-orders`: 3 per hour
- `POST /api/upload`: 20 per hour
- `POST /api/checkout`: 10 per hour
- All other mutating endpoints: 30 per hour

---

### WARNING: 5MB File Limit May Reject Legitimate Phone Photos

The plan sets a 5MB per-file limit. Modern smartphone cameras produce:
- iPhone 15 Pro: 48MP HEIC at 3-5MB, JPEG at 8-15MB
- Samsung Galaxy S24 Ultra: 200MP at 25-50MB
- Even "normal" 12MP phone photos can be 5-10MB in JPEG

A 5MB limit will frustrate many users whose uncompressed phone photos exceed this.

**Options (pick one):**
1. **Raise server limit to 10MB** and rely on client-side compression to keep actual uploads small
2. **Keep 5MB** but implement mandatory client-side compression (using `browser-image-compression` or Canvas API) that resizes to max 2000px before upload
3. **Keep 5MB** and display a clear, helpful error: "Photo is too large (X MB). Please try a smaller photo or take one with lower resolution."

**Recommendation:** Option 2. Client-side compression to 2000px max dimension before upload. This typically produces 500KB-2MB files from any phone camera. The server then resizes from 2000px to 1000px, which is trivial.

---

### WARNING: Checkout Endpoint Accepts `priceId` from Client Without Validation

```json
{
  "items": [
    { "priceId": "price_...", "quantity": 1 }
  ]
}
```

While using Stripe Price IDs (not raw amounts) is much better than accepting arbitrary prices, the backend should still validate that:
1. The `priceId` exists in the database (matches a known product's `stripePriceId`)
2. The associated product is `active: true`
3. The `quantity` is reasonable (e.g., 1-10, not 99999)

Without this validation, an attacker could:
- Use a price ID from a different Stripe account (would fail at Stripe, but creates noise)
- Use an old/deleted price ID
- Submit quantity: 0 or negative values

**Required fix:** Before creating the Checkout Session, look up each `priceId` in the Product table and verify it belongs to an active product.

---

### WARNING: Webhook Handler Missing Order/Fulfillment Model

The plan handles `checkout.session.completed` and `payment_intent.succeeded` but has no `Order` model in the Prisma schema. There is no place to record:
- Which products were purchased
- Payment status
- Fulfillment status
- Stripe session/payment intent IDs (for idempotency)

**Required fix:** Add an `Order` model:
```prisma
model Order {
  id                      String      @id @default(cuid())
  stripeCheckoutSessionId String      @unique
  stripePaymentIntentId   String?
  customerEmail           String
  status                  OrderStatus @default(PENDING)
  totalAmount             Int         // cents
  items                   OrderItem[]
  createdAt               DateTime    @default(now())
  updatedAt               DateTime    @updatedAt
}

model OrderItem {
  id        String  @id @default(cuid())
  orderId   String
  order     Order   @relation(fields: [orderId], references: [id])
  productId String
  product   Product @relation(fields: [productId], references: [id])
  quantity  Int
  priceAtPurchase Int // cents, snapshot at time of purchase
}

enum OrderStatus {
  PENDING
  PAID
  FULFILLED
  CANCELLED
  REFUNDED
}
```

The `@unique` on `stripeCheckoutSessionId` provides idempotency -- if the webhook fires twice, the second attempt to create the same order will be rejected by the unique constraint.

---

### WARNING: `originalName` in CustomOrderImage Stored Without Sanitization

The schema stores `originalName String` on `CustomOrderImage`. While this is not used for file storage (good -- cuid() is used), it IS stored in the database and presumably displayed in an admin UI.

If the original filename contains `<script>alert('xss')</script>.jpg` and the admin UI renders it without escaping, this is a stored XSS vulnerability.

**Required fix:** Sanitize `originalName` before storage:
- Strip HTML tags
- Truncate to 255 characters
- Replace or encode special characters
- Or better: only store the file extension and a truncated/cleaned base name

---

### WARNING: No Body Size Limit Configured for API Routes

Next.js App Router API routes accept request bodies up to 4MB by default. With 5 files at 5MB each, a custom order FormData payload can be 25MB+.

**Required fix:** Configure the body size limit in the route segment config:
```typescript
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '30mb',
    },
  },
};
```

Or for App Router, use `export const maxDuration` and handle streaming. The exact mechanism depends on whether the upload happens as a single multi-file FormData or as individual per-file requests.

**Recommendation:** Upload files individually (one per request, 5MB limit each) rather than as a batch. This is simpler to rate-limit, provides per-file progress feedback, and avoids large body parsing.

---

### WARNING: No HEIC Support

The plan accepts only `image/jpeg`, `image/png`, `image/webp`. iPhones default to HEIC format. Users who have not changed their camera settings will get an immediate rejection when uploading photos.

**Options:**
1. Add `image/heic` and `image/heif` to the accepted types list (requires Sharp HEIF support, which needs `libvips` compiled with HEIF -- may not be available on Vercel)
2. Do client-side HEIC-to-JPEG conversion using `heic2any` npm package
3. Accept HEIC files and convert server-side if Sharp supports it, with a fallback error message

**Recommendation:** Option 2 (client-side conversion) is safest -- it works regardless of server environment. Frontend_Dev should implement this.

---

### SUGGESTION: Prisma Schema - Add `email` Index on CustomOrder

Customers may submit multiple custom orders. An index on `email` allows efficient lookups:

```prisma
model CustomOrder {
  // ... existing fields
  @@index([email])
}
```

Also useful for duplicate submission detection (query recent orders by email).

---

### SUGGESTION: Seed Script Should Use Stripe Test Products

The plan mentions a seed script (step 9) but does not mention syncing seeded products to Stripe. If seeded products lack `stripePriceId`, the checkout flow will break.

**Recommendation:** The seed script should either:
1. Create products in Stripe and save the returned IDs, OR
2. Use pre-created Stripe test product/price IDs as constants

---

### SUGGESTION: Add Health Check Endpoint

Consider adding `GET /api/health` that checks database connectivity. Useful for monitoring and deployment verification.

---

### Summary: Backend Plan Issues by Priority

| Priority | Issue | Section |
|----------|-------|---------|
| CRITICAL | `public/uploads/` storage will not work on Vercel | 3.1 |
| CRITICAL | No magic byte validation (only MIME type check) | 3.3 |
| CRITICAL | No decompression bomb protection (Sharp limits) | 3.2 |
| CRITICAL | Admin routes have no authentication | 4.1-4.5 |
| CRITICAL | No rate limiting on any endpoint | All |
| WARNING | 5MB limit rejects legitimate phone photos | 3.3 |
| WARNING | Checkout priceId not validated against DB | 4.4 |
| WARNING | No Order model for payment tracking/idempotency | 2.1 |
| WARNING | `originalName` stored unsanitized (potential stored XSS) | 2.1 |
| WARNING | No body size limit configured for multi-file upload | 4.3 |
| WARNING | No HEIC support (iPhone default format) | 3.3 |
| SUGGESTION | Add email index on CustomOrder | 2.1 |
| SUGGESTION | Seed script should sync to Stripe | 7 |
| SUGGESTION | Add health check endpoint | New |

---

## 11. FRONTEND PLAN REVIEW (2026-02-08)

**Plan reviewed:** Frontend Implementation Plan v2 (`stateful-hatching-ladybug-agent-a04ba52.md`)

### Overall Assessment

This is a strong frontend plan. The v2 revisions clearly incorporated my initial review: accessible text colors, magic byte validation on the client, rate limit UX handling, and no client-side price sending. The color system, typography scale, and accessibility approach are well-thought-out. The remaining issues below are mostly WARNINGs and SUGGESTIONs -- this plan has zero CRITICAL security issues, which is rare.

---

### WARNING: No Client-Side Image Compression Before Upload

The team lead already flagged this, and the approved decisions table mandates "10MB server-side, with mandatory client-side compression." The current plan validates files at 10MB but does NOT compress them before upload.

A user with a 48MP iPhone photo at 12MB will get a "File too large" error. Even at 10MB, uncompressed phone photos will produce slow uploads on mobile connections.

**Required fix:** Add `browser-image-compression` or a Canvas-based resizer to `lib/validation.ts` (or a new `lib/image-compression.ts`):
- After magic byte validation passes, compress to max 2000px width, quality 0.85
- This typically reduces a 12MB phone photo to 500KB-2MB
- Show a brief "Optimizing photos..." state during compression
- Compression happens BEFORE upload starts, so the progress bar reflects actual upload size

This should be added to the Phase 4 implementation order (step 11-12 area).

---

### WARNING: No Mobile Camera Capture Attribute

The team lead also flagged this. The ImageUploader component description does not mention the `capture` attribute for mobile file inputs.

**Required fix:** The file input should offer camera access on mobile:
```html
<input type="file" accept="image/jpeg,image/png,image/webp,image/heic"
       capture="environment" multiple />
```

Note: `capture="environment"` uses the rear camera by default. On some mobile browsers, this forces camera-only (no gallery). To offer both options, consider using TWO buttons on mobile: "Take Photo" (with capture) and "Choose from Gallery" (without capture). Or omit `capture` and let the OS prompt the user for camera vs gallery (this is the default behavior on iOS and Android when `accept="image/*"` is used).

**Recommendation:** Use `accept="image/jpeg,image/png,image/webp,image/heic"` WITHOUT `capture` attribute. Both iOS and Android will prompt with camera + gallery options natively. Adding `capture` actually restricts the user to camera-only on some browsers, which is worse UX.

---

### WARNING: No Honeypot Field in Custom Order Form

Approved decision: "Honeypot fields on custom order form." The plan does not include this.

**Required fix:** Add a hidden form field to `CustomOrderForm.tsx`:
- A text input with `aria-hidden="true"`, `tabIndex={-1}`, positioned offscreen with CSS (not `display:none` -- bots detect that)
- Name it something enticing like `website` or `company`
- If this field has any value on submission, reject silently (return a fake success response to the bot, do not reveal detection)
- Backend must also check this field. Frontend honeypot alone is not sufficient -- the form can be posted directly.

---

### WARNING: Checkout API Contract Mismatch with Backend

The frontend plan sends:
```json
{ "items": [{ "productId": "...", "quantity": 1 }] }
```

The backend plan expects:
```json
{ "items": [{ "priceId": "price_...", "quantity": 1 }] }
```

The team lead noted this was "fixed" -- but the frontend plan (Section 3.5 and Section 11) still shows `productId`, not `priceId`. This needs to be reconciled.

**My recommendation:** Use `productId`, NOT `priceId`. Reasons:
1. The frontend should not know or care about Stripe Price IDs. Those are a backend/payment implementation detail.
2. The backend looks up the product by `productId`, finds the associated `stripePriceId`, and creates the session. This is more secure (the client never handles Stripe-internal IDs) and more flexible (backend can change pricing strategies without frontend changes).
3. This is actually what the frontend plan already does. The backend plan should adapt.

**Action needed:** Backend_Dev should change the checkout endpoint to accept `productId` and look up the `stripePriceId` server-side.

---

### WARNING: Cart State in localStorage Has No Expiration or Versioning

The cart is persisted in `localStorage` with no TTL or schema version.

**Problems:**
1. **Stale prices:** If a product price changes, the cart shows the old price. The user sees $49.99 in cart but is charged $59.99 at checkout (server uses current price). This is a trust/UX issue, not a security issue (server price wins).
2. **Stale products:** If a product is deleted or marked inactive, the cart still contains it. The checkout will fail with an unclear error.
3. **Schema changes:** If `CartItem` shape changes in a future deployment, old localStorage data may cause hydration errors or crashes.

**Required fixes:**
- On cart page load and before checkout, re-fetch product data for all cart items from the API. Update displayed prices. Remove items that are no longer available (with a user notification: "Some items in your cart are no longer available").
- Add a `cartVersion` number to the stored data. If the version in localStorage does not match the current code version, clear the cart and show a message.

---

### WARNING: `URL.createObjectURL()` Memory Leak Risk

The plan mentions "Preview thumbnails: URL.createObjectURL(), revoked on unmount." This is correct in principle, but the implementation must be careful:

- Each `URL.createObjectURL()` creates a blob URL that holds a reference to the file in memory.
- If the user adds and removes images multiple times without the component unmounting, URLs accumulate.
- Revocation must happen on EVERY remove action, not just on unmount.

**Required pattern:**
```
// On remove: revoke immediately
URL.revokeObjectURL(preview.url);

// On unmount: revoke all remaining
useEffect(() => {
  return () => previews.forEach(p => URL.revokeObjectURL(p.url));
}, []);
```

If the `previews` array is used as a dependency in the cleanup effect, it must be handled carefully to avoid revoking URLs that are still displayed. The safest approach is to revoke on remove AND on unmount.

---

### WARNING: No Handling of HEIC Client-Side Conversion

The plan accepts HEIC in the magic byte validation (good), but neither the frontend nor backend plan includes actual HEIC conversion logic. Sharp may or may not support HEIC on Vercel (it depends on the libvips build).

**Required fix for Frontend_Dev:** Add `heic2any` as a dependency. In the upload pipeline, after magic byte validation detects HEIC:
1. Convert HEIC to JPEG using `heic2any`
2. Then run the standard compression pipeline on the resulting JPEG
3. Show "Converting photo format..." during this step

This must happen before the general compression step and before upload.

---

### WARNING: Success Page Reads `session_id` from URL Without Validation

`/checkout/success?session_id=X` -- the success page presumably uses this session ID to display order details. If it fetches from `GET /api/checkout/session/[id]`, two concerns:

1. **Information disclosure:** Can any user access any session's details by guessing/enumerating IDs? The API must verify the session belongs to the requesting user (or only return non-sensitive info like "payment succeeded" + email).
2. **XSS via URL param:** If `session_id` is rendered anywhere on the page (even in a hidden field or data attribute), it must be sanitized. Stripe session IDs are `cs_test_...` format so this is low risk, but the principle stands.

**Required fix:** The backend `GET /api/checkout/session/[id]` route should only return: `{ status: "complete" | "expired", customerEmail: "j***@example.com" }` -- masked email, no full PII. The frontend should never render the raw session_id in the DOM.

---

### WARNING: Custom Order Form Lacks `noValidate` and Custom Validation Strategy

The plan uses React Hook Form but does not mention whether native HTML5 validation is disabled. If both HTML5 validation AND React Hook Form validation run simultaneously, users get confusing double error messages.

**Required fix:** Add `noValidate` to the `<form>` element and let React Hook Form handle all validation consistently. This also ensures error messages match the brand styling (HTML5 validation popups are browser-styled and ugly).

---

### SUGGESTION: Product Description Rendering -- XSS Consideration

Product descriptions come from the database (admin-created). If they are ever rendered using raw innerHTML injection (e.g., for rich text/markdown), this is an XSS vector if the admin interface is compromised or if an attacker gains DB access.

**Recommendation:** Render descriptions as plain text only. If rich text is needed later, use a sanitizer like `DOMPurify` before rendering. For launch, plain text is sufficient and safe. Never use React's unsafe HTML rendering for user or admin-provided content without sanitization.

---

### SUGGESTION: Missing `<meta>` / SEO Tags in Plan

The plan mentions SSG/ISR for product pages but does not mention:
- `generateMetadata()` for dynamic titles/descriptions on product pages
- Open Graph tags for social sharing (important for ecommerce)
- Structured data (JSON-LD Product schema for Google rich results)

**Recommendation:** Add `generateMetadata()` to product detail pages:
```ts
export async function generateMetadata({ params }): Promise<Metadata> {
  const product = await getProduct(params.slug);
  return {
    title: `${product.name} | Serenity Shop`,
    description: product.description.slice(0, 160),
    openGraph: { images: [product.images[0]] },
  };
}
```

This is not a security issue but is important for a shop site's discoverability.

---

### SUGGESTION: No Error Boundary in Plan

If a component throws during rendering (e.g., corrupted localStorage cart data, API returning unexpected shape), the entire page crashes with a white screen.

**Recommendation:** Add `error.tsx` files in the App Router for key routes (cart, checkout, custom-order) that show a branded error page with a "Return to Home" link instead of a blank screen.

---

### SUGGESTION: Image Upload Should Be Individual Requests, Not Batch

The plan submits all images as part of a single `POST /api/custom-orders` FormData. For 5 images at up to 10MB each, this is a 50MB+ single request.

**Problems:**
- No per-file progress (the browser shows progress for the entire request, not individual files)
- If the request fails at 80%, all files must be re-uploaded
- Harder to rate-limit (is this 1 request or 5 uploads?)
- Vercel serverless functions may timeout on large payloads

**Better approach:**
1. Upload each image individually to `POST /api/upload` (which processes and returns a URL)
2. Show per-file progress bars
3. Collect the returned URLs
4. Submit the form with `{ name, email, ..., imageUrls: ["url1", "url2", ...] }` as JSON

This separates concerns, enables retry per file, and keeps the form submission lightweight. However, it requires the backend to have a temporary/orphan image cleanup strategy (images uploaded but form never submitted).

This is a SUGGESTION, not a WARNING, because the single-request approach works -- it is just worse UX on slow connections.

---

### SUGGESTION: Missing Quantity Limits in Cart

The plan mentions a "quantity stepper" in the cart but does not specify bounds. Without limits:
- A user can set quantity to 0 (should remove the item instead)
- A user can set quantity to 99999 (unreasonable for handmade products)

**Recommendation:** Min 1, max 10 per item. Quantities of 0 trigger item removal with confirmation.

---

### Summary: Frontend Plan Issues by Priority

| Priority | Issue | Section |
|----------|-------|---------|
| WARNING | No client-side image compression before upload | 3.4 / Approved decision |
| WARNING | No mobile camera capture attribute discussion | 3.4 |
| WARNING | No honeypot field in custom order form | 3.4 / Approved decision |
| WARNING | Checkout sends productId but backend expects priceId -- reconcile | 3.5 vs Backend 4.4 |
| WARNING | Cart localStorage has no expiration/versioning, stale data risk | 3.5 |
| WARNING | URL.createObjectURL memory leak risk if not revoked on remove | 3.4 |
| WARNING | No HEIC client-side conversion (heic2any needed) | 6 |
| WARNING | Success page session_id exposure / info disclosure risk | 3.6 |
| WARNING | No noValidate on form (double validation with React Hook Form) | 3.4 |
| SUGGESTION | Product description XSS if rendered as HTML | General |
| SUGGESTION | Missing generateMetadata / OG tags / structured data | 2.1 |
| SUGGESTION | No error boundaries (error.tsx) | General |
| SUGGESTION | Single-request multi-file upload is worse UX than individual | 3.4 |
| SUGGESTION | No cart quantity limits (min/max) | 3.5 |

---

*Review complete. All three review sections (initial, backend, frontend) are now documented.*
