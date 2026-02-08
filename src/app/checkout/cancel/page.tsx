import Link from "next/link";
import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Checkout Cancelled",
};

export default function CheckoutCancelPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-2xl font-medium tracking-brand text-text-primary sm:text-3xl">
        Checkout Cancelled
      </h1>
      <p className="mt-4 text-text-secondary leading-relaxed">
        Your checkout was cancelled. No charges were made. Your cart items are
        still saved.
      </p>
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center">
        <Link href="/cart">
          <Button size="lg">Return to Cart</Button>
        </Link>
        <Link href="/products">
          <Button variant="outline" size="lg">
            Continue Shopping
          </Button>
        </Link>
      </div>
    </div>
  );
}
