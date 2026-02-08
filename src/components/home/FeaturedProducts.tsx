import Link from "next/link";
import { ProductCard } from "@/components/products/ProductCard";
import type { Product } from "@/lib/types";

interface FeaturedProductsProps {
  products: Product[];
}

export function FeaturedProducts({ products }: FeaturedProductsProps) {
  if (products.length === 0) return null;

  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-medium tracking-brand text-text-primary sm:text-3xl">
          Our Collection
        </h2>
        <p className="mt-3 text-text-secondary">
          Explore our handcrafted pet-themed keepsakes.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/products"
            className="text-sm font-medium tracking-wider text-text-secondary underline decoration-sage underline-offset-4 hover:text-text-primary transition-colors"
          >
            View All Products
          </Link>
        </div>
      </div>
    </section>
  );
}
