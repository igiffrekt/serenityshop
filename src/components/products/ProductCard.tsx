"use client";

import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/components/cart/CartProvider";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const primaryImage = product.images[0];

  function handleAddToCart() {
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
    <article className="group rounded-lg bg-white shadow-sm transition-all duration-300 ease-in-out hover:shadow-md motion-reduce:transition-none overflow-hidden">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden">
          {primaryImage ? (
            <Image
              src={primaryImage.url}
              alt={primaryImage.alt || product.name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-mint/20 text-text-muted">
              No image
            </div>
          )}
          <div className="absolute left-3 top-3">
            <Badge>{product.category.name}</Badge>
          </div>
        </div>
      </Link>

      <div className="p-5">
        <Link href={`/products/${product.slug}`}>
          <h3 className="font-medium tracking-wider text-text-primary hover:text-sage transition-colors">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1 text-lg font-medium text-text-secondary">
          {formatPrice(product.price)}
        </p>
        <div className="mt-4">
          <Button
            onClick={handleAddToCart}
            size="sm"
            className="w-full"
            disabled={!product.active}
          >
            Add to Cart
          </Button>
        </div>
      </div>
    </article>
  );
}
