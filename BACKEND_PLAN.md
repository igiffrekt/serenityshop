# Backend Implementation Plan - Serenity Shop

## 1. Project Initialization

### 1.1 Initialize Next.js 14 with TypeScript
- Run `npx create-next-app@14` with App Router, TypeScript, Tailwind CSS, ESLint
- Configure `tsconfig.json` with strict mode and path aliases (`@/` for `src/`)

### 1.2 Install Dependencies
- **ORM:** `prisma` + `@prisma/client`
- **Payments:** `stripe`
- **Image Processing:** `sharp`
- **Validation:** `zod` (runtime validation of API inputs)
- **Dev:** `@types/node`, existing TypeScript/ESLint tooling from create-next-app

### 1.3 Environment Variables (`.env.local`, added to `.gitignore`)
```
DATABASE_URL=postgresql://...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

---

## 2. Prisma Schema Design

### 2.1 Models

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Category {
  id          String    @id @default(cuid())
  name        String    @unique    // "Statues", "Keychains", "Lamps"
  slug        String    @unique
  description String?
  products    Product[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}

model Product {
  id              String   @id @default(cuid())
  name            String
  slug            String   @unique
  description     String
  price           Int      // Price in cents (Stripe convention)
  stripePriceId   String?  // Synced from Stripe
  stripeProductId String?  // Synced from Stripe
  images          ProductImage[]
  category        Category @relation(fields: [categoryId], references: [id])
  categoryId      String
  featured        Boolean  @default(false)
  active          Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([categoryId])
  @@index([active, featured])
}

model ProductImage {
  id        String  @id @default(cuid())
  url       String  // Path to processed WebP image
  alt       String?
  order     Int     @default(0)
  product   Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  productId String

  @@index([productId])
}

model CustomOrder {
  id          String            @id @default(cuid())
  name        String
  email       String
  phone       String?
  description String            // What the customer wants
  status      CustomOrderStatus @default(PENDING)
  images      CustomOrderImage[]
  createdAt   DateTime          @default(now())
  updatedAt   DateTime          @updatedAt
}

model CustomOrderImage {
  id            String      @id @default(cuid())
  url           String      // Path to processed WebP reference photo
  originalName  String
  customOrder   CustomOrder @relation(fields: [customOrderId], references: [id], onDelete: Cascade)
  customOrderId String

  @@index([customOrderId])
}

enum CustomOrderStatus {
  PENDING
  REVIEWED
  IN_PROGRESS
  COMPLETED
  CANCELLED
}
```

### 2.2 Design Rationale
- **Price in cents:** Stripe convention, avoids floating point issues
- **cuid() IDs:** URL-safe, sortable, no sequential enumeration
- **Slug fields:** SEO-friendly URLs for products and categories
- **Stripe IDs on Product:** Enables two-way sync; product created in our DB first, then synced to Stripe
- **Separate image tables:** Supports multiple images per product/order with ordering
- **Cascade deletes:** Images removed when parent product/order is deleted
- **Indexes:** On foreign keys and common query patterns

---

## 3. Image Upload & Processing Pipeline

### 3.1 Strategy
- Images uploaded via `FormData` to API route
- Processed server-side with Sharp: resize to max 1000px width (proportional height), convert to WebP
- Stored on local filesystem under `public/uploads/products/` and `public/uploads/custom-orders/`
- Returns the public URL path (e.g., `/uploads/products/abc123.webp`)

### 3.2 Processing Function (`src/lib/image-processing.ts`)
```typescript
// Pseudocode
async function processImage(buffer: Buffer, subfolder: string): Promise<string> {
  const filename = `${cuid()}.webp`;
  const outputPath = path.join(process.cwd(), 'public', 'uploads', subfolder, filename);

  await sharp(buffer)
    .resize({ width: 1000, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(outputPath);

  return `/uploads/${subfolder}/${filename}`;
}
```

### 3.3 Validation
- Max file size: 5MB per image
- Accepted MIME types: `image/jpeg`, `image/png`, `image/webp`
- Max 5 images per custom order submission
- Zod schema validates file metadata before processing

---

## 4. API Routes

All routes under `src/app/api/`. Return JSON. Use Zod for input validation.

### 4.1 Products (Catalog)

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/api/products` | List products (filterable by category, featured, active) |
| GET    | `/api/products/[slug]` | Get single product by slug |
| POST   | `/api/products` | Create product (with image upload) |
| PUT    | `/api/products/[id]` | Update product |
| DELETE | `/api/products/[id]` | Delete product (cascades images) |

**GET /api/products query params:**
- `category` (slug) - filter by category
- `featured` (boolean) - only featured
- `limit` (number, default 20, max 100)
- `offset` (number, default 0)

**POST /api/products** (FormData):
- `name`, `description`, `price` (cents), `categoryId`, `featured` (optional)
- `images` (File[], up to 5 files)
- Creates product in DB, processes images, creates Stripe Product + Price, saves Stripe IDs back

**Response shape:**
```json
{
  "id": "...",
  "name": "Handcrafted Cat Statue",
  "slug": "handcrafted-cat-statue",
  "description": "...",
  "price": 4999,
  "images": [{ "id": "...", "url": "/uploads/products/abc.webp", "alt": null, "order": 0 }],
  "category": { "id": "...", "name": "Statues", "slug": "statues" },
  "featured": true,
  "active": true,
  "stripePriceId": "price_...",
  "createdAt": "2024-..."
}
```

### 4.2 Categories

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/api/categories` | List all categories |
| POST   | `/api/categories` | Create category |

### 4.3 Custom Orders

| Method | Route | Description |
|--------|-------|-------------|
| POST   | `/api/custom-orders` | Submit custom order with reference images |
| GET    | `/api/custom-orders` | List custom orders (admin) |
| PATCH  | `/api/custom-orders/[id]` | Update status (admin) |

**POST /api/custom-orders** (FormData):
- `name`, `email`, `phone` (optional), `description`
- `images` (File[], 1-5 reference photos, required)
- Validates inputs with Zod, processes images, creates DB record

**Response shape:**
```json
{
  "id": "...",
  "name": "Jane Doe",
  "email": "jane@example.com",
  "description": "I'd like a statue of my golden retriever...",
  "status": "PENDING",
  "images": [{ "id": "...", "url": "/uploads/custom-orders/xyz.webp", "originalName": "my_dog.jpg" }],
  "createdAt": "2024-..."
}
```

### 4.4 Stripe Checkout

| Method | Route | Description |
|--------|-------|-------------|
| POST   | `/api/checkout` | Create Stripe Checkout Session |
| POST   | `/api/webhooks/stripe` | Handle Stripe webhook events |

**POST /api/checkout** (JSON):
```json
{
  "items": [
    { "priceId": "price_...", "quantity": 1 }
  ]
}
```
- Creates a Stripe Checkout Session in `payment` mode
- `success_url` and `cancel_url` point to frontend pages
- Returns `{ sessionUrl: "https://checkout.stripe.com/..." }`

**POST /api/webhooks/stripe:**
- Verifies signature using `STRIPE_WEBHOOK_SECRET`
- Handles events: `checkout.session.completed`, `payment_intent.succeeded`
- Uses raw body (not parsed JSON) for signature verification

### 4.5 Image Upload (Standalone)

| Method | Route | Description |
|--------|-------|-------------|
| POST   | `/api/upload` | Upload and process images (returns URLs) |

For use by admin product creation UI. Accepts FormData with `images` field.

---

## 5. Shared Utilities (`src/lib/`)

| File | Purpose |
|------|---------|
| `prisma.ts` | Singleton Prisma client (avoids hot-reload issues in dev) |
| `stripe.ts` | Singleton Stripe client instance |
| `image-processing.ts` | Sharp resize/convert logic |
| `validation.ts` | Shared Zod schemas for API input validation |
| `slugify.ts` | Generate URL-safe slugs from names |

---

## 6. File Structure

```
src/
  app/
    api/
      products/
        route.ts          (GET list, POST create)
        [slug]/
          route.ts        (GET by slug)
        [id]/
          route.ts        (PUT update, DELETE)
      categories/
        route.ts          (GET list, POST create)
      custom-orders/
        route.ts          (GET list, POST create)
        [id]/
          route.ts        (PATCH update status)
      checkout/
        route.ts          (POST create session)
      webhooks/
        stripe/
          route.ts        (POST webhook handler)
      upload/
        route.ts          (POST image upload)
    layout.tsx
    page.tsx
  lib/
    prisma.ts
    stripe.ts
    image-processing.ts
    validation.ts
    slugify.ts
prisma/
  schema.prisma
  seed.ts               (seed categories + sample products)
public/
  uploads/
    products/
    custom-orders/
```

---

## 7. Implementation Order

1. **Initialize project** - create-next-app, install deps, configure env
2. **Set up Prisma** - schema, generate client, create migration
3. **Create shared utilities** - prisma.ts, stripe.ts, image-processing.ts, validation.ts, slugify.ts
4. **Build category API** - GET/POST (simplest, tests DB connection)
5. **Build product API** - CRUD with image upload, Stripe product sync
6. **Build custom order API** - POST with multi-image upload
7. **Build checkout API** - Stripe Checkout Session creation
8. **Build Stripe webhook** - Event handling with signature verification
9. **Create seed script** - Categories + sample products
10. **Update CLAUDE.md** - Document all architectural decisions

---

## 8. Security Considerations

- **Input validation:** All API inputs validated with Zod before processing
- **File upload limits:** 5MB max per file, only image MIME types accepted, max 5 files per request
- **Stripe webhooks:** Signature verification before processing any events
- **No SQL injection:** Prisma parameterized queries by default
- **Environment variables:** All secrets in `.env.local`, never committed
- **CORS:** Next.js App Router handles same-origin by default
- **Image filenames:** Generated server-side (cuid), never use user-provided filenames

---

## 9. API Contract Summary for Frontend_Dev

Frontend will need:
- `GET /api/products?category=statues&featured=true&limit=20&offset=0` - Product listing
- `GET /api/products/[slug]` - Product detail page
- `GET /api/categories` - Navigation/filtering
- `POST /api/checkout` with `{ items: [{ priceId, quantity }] }` - Returns `{ sessionUrl }`
- `POST /api/custom-orders` with FormData (name, email, phone, description, images[]) - Returns order confirmation
- All prices in cents (divide by 100 for display)
- All images served as WebP from `/uploads/` paths
