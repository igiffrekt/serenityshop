"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "./CartProvider";

export function CartIcon() {
  const { totalItems } = useCart();

  return (
    <Link
      href="/cart"
      className="relative p-2 text-text-secondary hover:text-text-primary transition-colors"
      aria-label={`Shopping cart, ${totalItems} ${totalItems === 1 ? "item" : "items"}`}
    >
      <ShoppingBag size={22} />
      {totalItems > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-sage text-[10px] font-semibold text-white">
          {totalItems > 9 ? "9+" : totalItems}
        </span>
      )}
    </Link>
  );
}
