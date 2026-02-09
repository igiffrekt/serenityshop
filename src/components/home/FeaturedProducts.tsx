import Link from "next/link";
import { ProductCard } from "@/components/products/ProductCard";
import type { Product } from "@/lib/types";

interface FeaturedProductsProps {
  products: Product[];
}

export function FeaturedProducts({ products }: FeaturedProductsProps) {
  if (products.length === 0) return null;

  return (
    <section className="bg-white py-14 md:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        {/* Section title */}
        <p className="text-overline font-medium uppercase text-text-muted">
          Featured Collection
        </p>
        <h2 className="mt-2 text-[clamp(1.25rem,2.5vw,1.75rem)] font-semibold tracking-tight text-text-primary">
          Best Sellers
        </h2>

        {/* Product grid */}
        <div className="mt-8 grid gap-x-4 gap-y-10 grid-cols-2 md:grid-cols-3">
          {products.slice(0, 4).map((product, index) => (
            <div
              key={product.id}
              className="animate-slide-up motion-reduce:animate-none"
              style={{ animationDelay: `${index * 80}ms` }}
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
          >
            View All Products
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
