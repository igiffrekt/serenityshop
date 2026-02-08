import Link from "next/link";
import { Button } from "@/components/ui/Button";

export function HeroSection() {
  return (
    <section className="bg-cream">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28 lg:px-8 lg:py-36">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-medium tracking-brand text-text-primary sm:text-4xl lg:text-5xl">
            Handcrafted keepsakes inspired by your pet
          </h1>
          <p className="mt-6 text-lg text-text-secondary leading-relaxed">
            Transform your favorite pet photos into beautifully crafted statues,
            keychains, and lamps. Each piece is made with care to capture your
            companion&apos;s unique spirit.
          </p>

          {/* Decorative mint rule - matches brand book */}
          <div className="mt-8 h-0.5 w-24 bg-mint" aria-hidden="true" />

          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <Link href="/products">
              <Button size="lg">Shop Collection</Button>
            </Link>
            <Link href="/custom-order">
              <Button variant="outline" size="lg">
                Custom Order
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
