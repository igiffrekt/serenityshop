import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImageGallery } from "@/components/products/ProductImageGallery";
import { AddToCartButton } from "@/components/products/AddToCartButton";
import { ProductGrid } from "@/components/products/ProductGrid";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/lib/types";

async function getProduct(slug: string): Promise<Product | null> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/products/${slug}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getRelatedProducts(
  categorySlug: string,
  excludeSlug: string,
): Promise<Product[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(
      `${baseUrl}/api/products?category=${categorySlug}&limit=3`,
      { next: { revalidate: 60 } },
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.products ?? []).filter(
      (p: Product) => p.slug !== excludeSlug,
    );
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = await getProduct(params.slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.name,
    description: product.description.substring(0, 160),
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const product = await getProduct(params.slug);
  if (!product) notFound();

  const related = await getRelatedProducts(
    product.category.slug,
    product.slug,
  );

  return (
    <div>
      {/* Main product section */}
      <div className="border-b border-[#eee]">
        <div className="grid md:grid-cols-[1.4fr_1fr]">
          {/* Product image -- large, takes full left column */}
          <div className="bg-gradient-to-br from-cream to-mint/5">
            <ProductImageGallery
              images={product.images}
              productName={product.name}
            />
          </div>

          {/* Product info panel */}
          <div className="px-6 py-8 md:px-10 md:py-12 lg:px-14">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="mb-6">
              <ol className="flex items-center gap-1.5 text-[13px] text-text-muted">
                <li>
                  <Link href="/" className="hover:text-text-primary transition-colors">
                    Home
                  </Link>
                </li>
                <li className="text-sage" aria-hidden="true">/</li>
                <li>
                  <Link href="/products" className="hover:text-text-primary transition-colors">
                    Products
                  </Link>
                </li>
                <li className="text-sage" aria-hidden="true">/</li>
                <li className="text-text-primary" aria-current="page">
                  {product.name}
                </li>
              </ol>
            </nav>

            {/* Title + category */}
            <h1 className="text-[clamp(1.5rem,3vw,2.25rem)] font-semibold tracking-tight text-text-primary leading-tight">
              {product.name}
            </h1>
            <p className="mt-1 text-base font-medium text-text-muted">
              {product.category.name}
            </p>

            {/* Price */}
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-[clamp(1.25rem,2.5vw,1.75rem)] font-semibold text-text-primary">
                {formatPrice(product.price)}
              </span>
            </div>

            {/* Add to Cart button -- full-width, dark */}
            <div className="mt-6">
              <AddToCartButton product={product} />
            </div>

            {/* Description */}
            <p className="mt-6 text-sm text-text-secondary leading-relaxed whitespace-pre-line">
              {product.description}
            </p>

            {/* Trust indicators */}
            <div className="mt-8 space-y-3 border-t border-[#eee] pt-6">
              <div className="flex items-center gap-3 text-[13px] text-text-secondary">
                <svg className="h-4 w-4 flex-shrink-0 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
                </svg>
                <span>In stock. Ships within 1-2 business days</span>
              </div>
              <div className="flex items-center gap-3 text-[13px] text-text-secondary">
                <svg className="h-4 w-4 flex-shrink-0 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
                </svg>
                <span>Handcrafted with premium materials</span>
              </div>
              <div className="flex items-center gap-3 text-[13px] text-text-secondary">
                <svg className="h-4 w-4 flex-shrink-0 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                </svg>
                <span>Made with love for your pet</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <section className="px-6 py-12 md:py-16 lg:px-10">
          <h2 className="text-xl font-semibold tracking-tight text-text-primary">
            You may also like
          </h2>
          <div className="mt-6">
            <ProductGrid products={related.slice(0, 4)} />
          </div>
        </section>
      )}
    </div>
  );
}
