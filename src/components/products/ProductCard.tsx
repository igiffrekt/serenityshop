"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const primaryImage = product.images[0];

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!product.active) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: primaryImage?.url ?? "",
      categoryName: product.category.name,
      quantity: 1,
    });
  }

  return (
    <article className="group rounded-2xl bg-white shadow-card hover:shadow-card-hover hover:-translate-y-2 transition-all duration-500 motion-reduce:hover:transform-none">
      <Link href={`/products/${product.slug}`} className="block">
        {/* Image container */}
        <div className="relative aspect-[7/8] overflow-hidden rounded-t-2xl bg-gradient-to-br from-cream to-mint/10">
          {primaryImage ? (
            <Image
              src={primaryImage.url}
              alt={primaryImage.alt || product.name}
              fill
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-text-muted">
              <div className="text-center">
                <svg
                  className="mx-auto h-12 w-12 text-sage/30"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z"
                  />
                </svg>
                <p className="mt-2 text-xs">No image</p>
              </div>
            </div>
          )}

          {/* Gradient overlay on hover */}
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 motion-reduce:transition-none"
            aria-hidden="true"
          />

          {/* Glassmorphic category badge */}
          <span className="absolute left-3 top-3 rounded-full bg-white/70 backdrop-blur-md border border-white/50 px-3 py-1.5 text-xs font-medium text-text-primary">
            {product.category.name}
          </span>

          {/* Quick-add overlay on hover */}
          <div className="absolute inset-x-0 bottom-0 translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-400 ease-out motion-reduce:transition-none">
            <div className="p-3">
              <button
                onClick={handleAddToCart}
                disabled={!product.active}
                className="w-full rounded-md bg-white/95 backdrop-blur-sm py-2.5 text-[13px] font-medium tracking-wide text-text-primary transition-colors hover:bg-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
              >
                Quick Add
              </button>
            </div>
          </div>
        </div>

        {/* Product info */}
        <div className="p-4">
          <h3 className="text-[15px] font-semibold tracking-tight text-sage group-hover:text-text-primary transition-colors duration-300">
            {product.name}
          </h3>
          <p className="mt-1.5 text-sm font-semibold text-text-primary">
            {formatPrice(product.price)}
          </p>
        </div>
      </Link>
    </article>
  );
}
