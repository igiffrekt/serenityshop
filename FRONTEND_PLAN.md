# Frontend Implementation Plan - Serenity Shop

## 1. Design System & Tailwind Configuration

### 1.1 Tailwind Config (`tailwind.config.ts`)
Extend the default Tailwind theme with Serenity brand tokens:

```ts
// Brand color palette from Serenity_Brand.pdf
colors: {
  cream:      '#f2e9dc',  // warm background, card fills
  gold:       '#ecd7a7',  // accents, hover states, borders
  'muted-gold': '#c7b591', // secondary text, subtle accents
  olive:      '#788361',  // dark text on light backgrounds, CTAs
  mint:       '#bcdecf',  // primary brand color, logo, buttons
  sage:       '#84b7a7',  // button hover, active states, links
}

fontFamily: {
  brand: ['Montserrat', 'sans-serif'],  // weight 500 (Medium)
}

letterSpacing: {
  brand:     '0.22em',   // tracking 220 - for headings
  'brand-wide': '0.27em', // tracking 270 - for SERENITY logo text
}
```

### 1.2 Typography Scale
- **Logo/Brand name:** Montserrat Medium, tracking-brand-wide (0.27em), uppercase
- **H1:** Montserrat Medium, 3rem/3.5rem, tracking-brand (0.22em), text-olive
- **H2:** Montserrat Medium, 2rem/2.5rem, tracking-brand, text-olive
- **H3:** Montserrat Medium, 1.5rem, tracking-wider, text-olive
- **Body:** Montserrat Medium, 1rem, tracking-normal, text-olive/80
- **Small/Caption:** Montserrat Medium, 0.875rem, text-muted-gold

### 1.3 Component Design Tokens
- **Border radius:** Minimal - `rounded-lg` (8px) for cards, `rounded-full` for pills/badges
- **Shadows:** Subtle - `shadow-sm` to `shadow-md`, never harsh
- **Spacing:** Generous whitespace - sections use `py-16 md:py-24`, cards use `p-6 md:p-8`
- **Transitions:** Gentle - `transition-all duration-300 ease-in-out`
- **Max content width:** `max-w-7xl` (1280px) centered

## 2. Page Architecture (Next.js App Router)

### 2.1 Layout Structure

```
src/
  app/
    layout.tsx              # Root layout: <html>, Montserrat font, Navbar, Footer, CartProvider
    page.tsx                # Homepage
    products/
      page.tsx              # Product catalog with category filtering
      [slug]/
        page.tsx            # Product detail page
    custom-order/
      page.tsx              # Custom order form with image upload
    cart/
      page.tsx              # Cart review page
    checkout/
      success/
        page.tsx            # Post-payment success page
      cancel/
        page.tsx            # Checkout cancelled page
    api/                    # Backend_Dev owns this directory
  components/
    layout/
      Navbar.tsx            # Sticky nav: logo, Shop, Custom Order, Cart icon with count
      Footer.tsx            # Brand footer: links, tagline, social
      Container.tsx         # max-w-7xl mx-auto px-4 wrapper
    ui/
      Button.tsx            # Primary (mint bg, olive text), Secondary (outline), variants
      Card.tsx              # Product card with image, name, price, category badge
      Badge.tsx             # Category pill badges (Statues, Keychains, Lamps)
      Input.tsx             # Styled form input
      Textarea.tsx          # Styled textarea
      Select.tsx            # Styled select dropdown
      ImageGallery.tsx      # Product detail image gallery with thumbnails
      LoadingSpinner.tsx    # Branded loading state
      Toast.tsx             # Success/error notification toasts
    products/
      ProductGrid.tsx       # Responsive grid of ProductCards
      ProductCard.tsx       # Individual product card
      CategoryFilter.tsx    # Filter pills for Statues/Keychains/Lamps/All
      ProductImageGallery.tsx # Enlarged image view with thumbnail strip
    custom-order/
      CustomOrderForm.tsx   # Full form: pet info, product type, description
      ImageUploader.tsx     # Drag-and-drop zone with preview thumbnails
      ImagePreview.tsx      # Single uploaded image thumbnail with remove button
    cart/
      CartProvider.tsx      # React Context for cart state (localStorage-persisted)
      CartItem.tsx          # Single cart line item
      CartSummary.tsx       # Subtotal, checkout button
      CartIcon.tsx          # Navbar cart icon with item count badge
    home/
      HeroSection.tsx       # Full-width hero with tagline + CTA
      FeaturedProducts.tsx  # 3-4 featured product cards
      HowItWorks.tsx        # 3-step process for custom orders
      Testimonials.tsx      # Social proof section (static for now)
  lib/
    cart.ts                 # Cart context logic, types, localStorage helpers
    api.ts                  # Fetch wrappers for API routes
    types.ts                # Shared TypeScript interfaces
    utils.ts                # cn() classname merge, formatPrice, etc.
    constants.ts            # Category list, nav links, site metadata
```

### 2.2 Shared Types (`lib/types.ts`)

```ts
// Proposed types (will align with Backend_Dev's Prisma schema)
type Category = 'STATUE' | 'KEYCHAIN' | 'LAMP';

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;           // in cents
  images: string[];        // URLs to processed WebP images
  category: Category;
  inStock: boolean;
  featured: boolean;
  createdAt: string;
}

interface CartItem {
  product: Product;
  quantity: number;
}

interface CustomOrderFormData {
  customerName: string;
  email: string;
  phone?: string;
  productType: Category;
  petName: string;
  description: string;
  referenceImages: File[];  // uploaded pet photos
}
```

## 3. Page-by-Page Specification

### 3.1 Homepage (`app/page.tsx`)

**Hero Section:**
- Full-width, cream background (`bg-cream`)
- Large heading: "Handcrafted keepsakes inspired by your pet" in olive, tracking-brand
- Subheading in muted-gold
- Two CTAs: "Shop Collection" (mint button) and "Custom Order" (outline button)
- Decorative mint horizontal rule (matching brand book divider)

**Featured Products:**
- Section heading: "Our Collection"
- 3-4 ProductCards in responsive grid (1 col mobile, 2 col tablet, 3-4 col desktop)
- "View All Products" link at bottom

**How It Works (Custom Orders):**
- 3-step numbered process with icons:
  1. "Upload your pet's photos" - camera/upload icon
  2. "Choose your product" - selection icon (Statue, Keychain, or Lamp)
  3. "Receive your keepsake" - package/heart icon
- CTA: "Start Your Custom Order"
- Background: white or very light mint tint

**Testimonials (static):**
- 2-3 testimonial cards with quote, customer name
- Carousel or grid layout

### 3.2 Product Catalog (`app/products/page.tsx`)

- Page heading: "Our Collection"
- **CategoryFilter** component: horizontal pill buttons for "All", "Statues", "Keychains", "Lamps"
  - Active state: mint bg with olive text
  - Inactive: outline with muted-gold border
  - Uses URL search params (`?category=STATUE`) for shareable/bookmarkable URLs
- **ProductGrid**: Responsive grid of ProductCards
  - Mobile: 1 column
  - Tablet: 2 columns
  - Desktop: 3 columns
  - Gap: 6-8 (1.5-2rem)
- **ProductCard**:
  - Product image (aspect-ratio 4/3, object-cover, rounded-lg)
  - Category badge (top-left overlay)
  - Product name (Montserrat, olive)
  - Price (formatted: "$XX.XX")
  - "Add to Cart" button or "View Details" link
  - Subtle hover: lift shadow + scale(1.02)
- Empty state for no products matching filter
- Data fetching: Server component calling `GET /api/products?category=X`

### 3.3 Product Detail (`app/products/[slug]/page.tsx`)

- Breadcrumb: Home > Products > [Product Name]
- Two-column layout (stacked on mobile):
  - **Left (60%):** Image gallery
    - Large main image (aspect-ratio 4/3 or 1/1)
    - Thumbnail strip below (horizontal scroll on mobile)
    - Click thumbnail to swap main image
    - Main image uses `next/image` with priority loading
  - **Right (40%):** Product info
    - Category badge
    - Product name (H1, olive, tracking-brand)
    - Price (large, sage)
    - Description (body text, olive/80)
    - Quantity selector (optional, default 1)
    - "Add to Cart" button (full-width, mint bg, olive text)
    - In-stock indicator
- Below: Related products section (same category, max 3)
- Data fetching: Server component with `generateStaticParams` for SSG + ISR

### 3.4 Custom Order Form (`app/custom-order/page.tsx`)

- Page heading: "Create Your Custom Keepsake"
- Intro text explaining the process
- **Form fields:**
  - Your Name (required)
  - Email (required, validated)
  - Phone (optional)
  - Product Type (select: Statue, Keychain, Lamp)
  - Pet's Name (required)
  - Description / Special Instructions (textarea)
  - **Reference Photos** (ImageUploader component)
- **ImageUploader component:**
  - Drag-and-drop zone with dashed border (mint)
  - "Drop photos here or click to browse" text
  - Click to open file picker
  - Accepts: image/jpeg, image/png, image/webp, image/heic
  - Max file size: 10MB per file (configurable)
  - Max files: 5
  - **On upload:** Show preview thumbnails in a grid below the drop zone
  - Each thumbnail has: image preview, filename, file size, X button to remove
  - **Validation:** File type check, file size check, max count check
  - **Accessibility:** Keyboard-navigable, screen reader announcements for add/remove
  - Files stored in React state; sent as FormData on submit
- Submit button: "Submit Custom Order"
- **On submit:** POST to `/api/custom-orders` as multipart/form-data
- Success state: confirmation message, order reference
- Loading state: spinner on button, form disabled
- Error handling: inline validation + toast for server errors

### 3.5 Cart (`app/cart/page.tsx`)

- **Cart state management:** React Context + localStorage
  - `CartProvider` wraps the app in root layout
  - Actions: addItem, removeItem, updateQuantity, clearCart
  - Persists to localStorage on every change, hydrates on mount
  - Handles SSR gracefully (no localStorage on server)
- **Cart page:**
  - List of CartItems: image thumbnail, name, price, quantity stepper, remove button, line total
  - Cart summary sidebar (or below on mobile): subtotal, "Proceed to Checkout" button
  - Empty cart state: "Your cart is empty" + link to shop
- **Checkout flow:**
  - "Proceed to Checkout" calls `POST /api/checkout` with cart items
  - Backend creates a Stripe Checkout Session and returns the session URL
  - Frontend redirects to Stripe Checkout (stripe.redirectToCheckout or window.location)
  - On success: redirect to `/checkout/success?session_id=X` - show confirmation, clear cart
  - On cancel: redirect to `/checkout/cancel` - show message, link back to cart

### 3.6 Checkout Success/Cancel Pages

**Success (`app/checkout/success/page.tsx`):**
- "Thank you for your order!" heading
- Order confirmation details (fetched from session_id if needed)
- "Continue Shopping" CTA
- Cart cleared on mount

**Cancel (`app/checkout/cancel/page.tsx`):**
- "Checkout cancelled" heading
- "Return to Cart" CTA
- Cart preserved

## 4. Responsive Breakpoints & Mobile-First

All components designed mobile-first, progressively enhanced:
- **Mobile (default):** Single column, stacked layouts, hamburger nav
- **Tablet (`md: 768px`):** 2-column grids, side-by-side layouts begin
- **Desktop (`lg: 1024px`):** Full multi-column layouts, expanded nav
- **Wide (`xl: 1280px`):** Max content width reached, centered

### Navigation:
- **Mobile:** Logo left, hamburger right. Slide-out drawer with links + cart icon.
- **Desktop:** Logo left, nav links center, cart icon right. Sticky on scroll.

## 5. Accessibility (WCAG 2.1 AA)

- All interactive elements have visible focus styles (ring-2 ring-sage ring-offset-2)
- Color contrast: olive (#788361) on cream (#f2e9dc) = ~4.5:1 ratio (passes AA for large text; will verify and use darker variant for body text if needed)
- All images have descriptive alt text
- Form inputs have associated labels (not just placeholders)
- Error messages linked to inputs via aria-describedby
- Image uploader: keyboard-operable (Enter/Space to open picker), aria-live for status updates
- Skip-to-content link
- Semantic HTML: nav, main, section, article, footer
- Reduced motion: `motion-reduce:` variants for animations

### Contrast note:
Olive (#788361) on cream (#f2e9dc) contrast ratio is approximately 3.4:1 - this fails AA for normal text. I will:
- Use a darker olive variant (`#5a6344` or similar) for body text to ensure 4.5:1+
- Keep the original olive for large headings (which only need 3:1)
- Add `text-olive-dark` to the Tailwind config as needed

## 6. State Management Approach

- **Server state (products):** Next.js server components fetch from API routes. No client-side state library needed for product data.
- **Cart state:** React Context + useReducer, persisted to localStorage. Kept client-side only.
- **Form state:** React Hook Form for the custom order form (validation, file handling, submission state).
- **No global state library** (Redux, Zustand, etc.) needed for this scope.

## 7. Key Dependencies to Add

```
next (14+)            # Framework (Backend_Dev scaffolds this)
react, react-dom      # Core
typescript             # Language
tailwindcss            # Styling
@tailwindcss/forms     # Form reset plugin
next/font              # Montserrat via next/font/google
react-hook-form        # Form management for custom order
clsx / tailwind-merge  # Classname utilities
lucide-react           # Icons (lightweight, tree-shakeable)
@stripe/stripe-js      # Stripe client-side SDK (for redirectToCheckout if needed)
```

No additional UI component library (no shadcn, no MUI). We build all components from scratch to match the brand exactly and keep the bundle lean.

## 8. Image Handling

- Product images: Served as WebP from backend processing pipeline. Displayed via `next/image` with appropriate width/height and lazy loading.
- Upload previews: `URL.createObjectURL()` for instant client-side previews. Revoked on unmount to prevent memory leaks.
- Upload transport: `FormData` with `File` objects sent to backend endpoint.

## 9. SEO & Performance

- `metadata` exports on every page (title, description, OG tags)
- `next/image` for all product images (automatic optimization, WebP, responsive srcset)
- Server components by default; client components only where interactivity is needed (cart, forms, image gallery)
- `generateStaticParams` for product detail pages (SSG + ISR)
- Lighthouse target: 90+ across all categories

## 10. Implementation Order

Phase 1 - Foundation (depends on Backend_Dev scaffolding Next.js project):
1. Tailwind config with brand tokens
2. Root layout with Montserrat font, global styles
3. Navbar and Footer components
4. Container, Button, Card, Badge base components

Phase 2 - Pages:
5. Homepage (Hero, HowItWorks, FeaturedProducts - can use mock data initially)
6. Product catalog page with CategoryFilter and ProductGrid
7. Product detail page with ImageGallery

Phase 3 - Interactivity:
8. CartProvider context + CartIcon + Cart page
9. Stripe Checkout integration (frontend redirect flow)
10. Checkout success/cancel pages

Phase 4 - Custom Orders:
11. ImageUploader component (drag-and-drop, previews, validation)
12. CustomOrderForm with React Hook Form
13. Form submission to backend

Phase 5 - Polish:
14. Loading states, error boundaries, empty states
15. Mobile navigation (hamburger + drawer)
16. Accessibility audit and fixes
17. Responsive testing across breakpoints

## 11. API Contract Expectations (to align with Backend_Dev)

I expect the following endpoints. Will adjust once Backend_Dev confirms:

| Method | Route | Purpose | Request | Response |
|--------|-------|---------|---------|----------|
| GET | `/api/products` | List products | `?category=STATUE` | `{ products: Product[] }` |
| GET | `/api/products/[slug]` | Single product | - | `{ product: Product }` |
| POST | `/api/custom-orders` | Submit custom order | FormData (fields + files) | `{ orderId: string, message: string }` |
| POST | `/api/checkout` | Create Stripe session | `{ items: {productId, qty}[] }` | `{ url: string }` (Stripe Checkout URL) |
| GET | `/api/checkout/session/[id]` | Verify payment | - | `{ status, customerEmail }` |

## 12. Coordination Notes

- **Backend_Dev** scaffolds the Next.js project; I build on top of it
- If Backend_Dev hasn't scaffolded yet, I can scaffold the project and they build API routes within it
- Image upload endpoint must accept multipart/form-data with multiple files
- Stripe Checkout: Backend creates session, frontend redirects - no embedded Stripe Elements needed
