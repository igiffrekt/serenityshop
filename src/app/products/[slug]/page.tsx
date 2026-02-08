import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8">
        <ol className="flex items-center gap-2 text-sm text-text-muted">
          <li>
            <Link href="/" className="hover:text-text-primary transition-colors">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/products"
              className="hover:text-text-primary transition-colors"
            >
              Products
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-text-primary" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      {/* Product layout */}
      <div className="grid gap-10 md:grid-cols-[1.2fr_1fr] lg:gap-16">
        {/* Images */}
        <ProductImageGallery
          images={product.images}
          productName={product.name}
        />

        {/* Details */}
        <div>
          <Badge>{product.category.name}</Badge>
          <h1 className="mt-4 text-2xl font-medium tracking-brand text-text-primary sm:text-3xl">
            {product.name}
          </h1>
          <p className="mt-3 text-2xl font-medium text-text-primary">
            {formatPrice(product.price)}
          </p>
          <p className="mt-6 text-text-secondary leading-relaxed whitespace-pre-line">
            {product.description}
          </p>

          <div className="mt-8">
            <AddToCartButton product={product} />
          </div>
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16 md:mt-24">
          <h2 className="text-xl font-medium tracking-brand text-text-primary sm:text-2xl">
            You may also like
          </h2>
          <div className="mt-6">
            <ProductGrid products={related.slice(0, 3)} />
          </div>
        </section>
      )}
    </div>
  );
}
