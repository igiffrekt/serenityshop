"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import type { Product } from "@/lib/types";

interface AddToCartButtonProps {
  product: Product;
}

export function AddToCartButton({ product }: AddToCartButtonProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  function handleAdd() {
    if (!product.active) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.images[0]?.url ?? "",
      categoryName: product.category.name,
      quantity: 1,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  return (
    <button
      onClick={handleAdd}
      disabled={!product.active}
      className="w-full rounded-full bg-gradient-to-r from-mint to-sage py-3.5 text-[15px] font-medium tracking-wide text-text-on-mint shadow-lg shadow-mint/25 transition-all duration-200 hover:shadow-xl hover:shadow-sage/30 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
    >
      {added ? (
        <span className="inline-flex items-center gap-2">
          <Check size={16} aria-hidden="true" />
          Added to Cart
        </span>
      ) : (
        "Add to Cart"
      )}
    </button>
  );
}
