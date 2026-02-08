"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/components/cart/CartProvider";
import { formatPrice } from "@/lib/utils";
import { MAX_CART_QUANTITY } from "@/lib/constants";

export default function CartPage() {
  const { items, removeItem, updateQuantity, refreshCart, subtotal } =
    useCart();
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  // Refresh cart on mount to catch stale prices or removed products
  useEffect(() => {
    let cancelled = false;
    refreshCart().then((w) => {
      if (!cancelled && w.length > 0) {
        setWarnings(w);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleCheckout() {
    setCheckoutLoading(true);
    setError(null);
    try {
      // Re-refresh before checkout to get latest data
      const freshWarnings = await refreshCart();
      if (freshWarnings.length > 0) {
        setWarnings(freshWarnings);
        setCheckoutLoading(false);
        return;
      }

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      if (res.status === 429) {
        const retryAfter = res.headers.get("Retry-After");
        setError(
          retryAfter
            ? `Too many checkout attempts. Please wait ${retryAfter} seconds.`
            : "Too many checkout attempts. Please wait a moment.",
        );
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Checkout failed. Please try again.");
        return;
      }

      const data = await res.json();
      if (data.sessionUrl) {
        window.location.href = data.sessionUrl;
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setCheckoutLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-medium tracking-brand text-text-primary">
          Your Cart
        </h1>
        <p className="mt-4 text-text-secondary">Your cart is empty.</p>
        <div className="mt-8">
          <Link href="/products">
            <Button>Continue Shopping</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <h1 className="text-2xl font-medium tracking-brand text-text-primary sm:text-3xl">
        Your Cart
      </h1>

      {/* Stale-cart warnings */}
      {warnings.length > 0 && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-gold bg-gold/10 p-4"
        >
          <p className="text-sm font-medium text-text-primary">
            Your cart was updated:
          </p>
          <ul className="mt-1 list-disc pl-5 text-sm text-text-secondary">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
        {/* Items */}
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.productId}
              className="flex gap-4 rounded-lg bg-white p-4 shadow-sm"
            >
              {/* Thumbnail */}
              <Link
                href={`/products/${item.slug}`}
                className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg"
              >
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                ) : (
                  <div className="h-full w-full bg-mint/20" />
                )}
              </Link>

              {/* Details */}
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <Link
                    href={`/products/${item.slug}`}
                    className="font-medium text-text-primary hover:text-sage transition-colors"
                  >
                    {item.name}
                  </Link>
                  <p className="text-sm text-text-muted">{item.categoryName}</p>
                </div>

                <div className="flex items-center justify-between">
                  {/* Quantity */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        updateQuantity(item.productId, item.quantity - 1)
                      }
                      disabled={item.quantity <= 1}
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-muted-gold text-text-secondary hover:border-sage hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-muted-gold disabled:hover:text-text-secondary"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-8 text-center text-sm font-medium text-text-primary">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() =>
                        updateQuantity(item.productId, item.quantity + 1)
                      }
                      disabled={item.quantity >= MAX_CART_QUANTITY}
                      aria-label={`Increase quantity of ${item.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-muted-gold text-text-secondary hover:border-sage hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-muted-gold disabled:hover:text-text-secondary"
                    >
                      <Plus size={14} />
                    </button>
                    <button
                      onClick={() => removeItem(item.productId)}
                      aria-label={`Remove ${item.name} from cart`}
                      className="ml-2 p-1 text-text-muted hover:text-error transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Line total */}
                  <p className="font-medium text-text-primary">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="rounded-lg bg-white p-6 shadow-sm h-fit lg:sticky lg:top-24">
          <h2 className="text-lg font-medium tracking-wider text-text-primary">
            Order Summary
          </h2>
          <div className="mt-4 flex items-center justify-between border-t border-gold/30 pt-4">
            <span className="text-text-secondary">Subtotal</span>
            <span className="text-lg font-medium text-text-primary">
              {formatPrice(subtotal)}
            </span>
          </div>
          <p className="mt-1 text-xs text-text-muted">
            Shipping calculated at checkout.
          </p>

          {error && (
            <p className="mt-3 text-sm text-error" role="alert">
              {error}
            </p>
          )}

          <Button
            onClick={handleCheckout}
            size="lg"
            className="mt-6 w-full"
            disabled={checkoutLoading}
          >
            {checkoutLoading ? "Processing..." : "Proceed to Checkout"}
          </Button>
        </div>
      </div>
    </div>
  );
}
