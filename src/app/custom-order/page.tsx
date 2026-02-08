import type { Metadata } from "next";
import { CustomOrderForm } from "@/components/custom-order/CustomOrderForm";

export const metadata: Metadata = {
  title: "Custom Order",
  description:
    "Upload photos of your pet and we'll create a handcrafted statue, keychain, or lamp in their likeness.",
};

export default function CustomOrderPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 md:py-16">
      <h1 className="text-2xl font-medium tracking-brand text-text-primary sm:text-3xl">
        Create Your Custom Keepsake
      </h1>
      <p className="mt-4 text-text-secondary leading-relaxed">
        Upload clear photos of your pet from different angles and tell us what
        you&apos;d like. We&apos;ll handcraft a one-of-a-kind statue, keychain,
        or lamp that captures their unique spirit.
      </p>

      {/* Decorative mint rule */}
      <div className="mt-6 h-0.5 w-16 bg-mint" aria-hidden="true" />

      <div className="mt-8">
        <CustomOrderForm />
      </div>
    </div>
  );
}
