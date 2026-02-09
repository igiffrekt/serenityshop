import Link from "next/link";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { HowItWorks } from "@/components/home/HowItWorks";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { Button } from "@/components/ui/Button";
import type { Product } from "@/lib/types";

async function getFeaturedProducts(): Promise<Product[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/products?featured=true&limit=3`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.products ?? [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const products = await getFeaturedProducts();

  return (
    <>
      <HeroSection
        featuredImage={
          products[0]?.images[0]
            ? {
                url: products[0].images[0].url,
                alt: products[0].images[0].alt || products[0].name,
              }
            : undefined
        }
      />
      <WaveDivider className="text-white -mt-1" />
      <FeaturedProducts products={products} />
      <WaveDivider className="text-mint/10" flip />
      <HowItWorks />
      <WaveDivider className="text-surface-dark" />

      {/* Dark CTA section (Behance color blocking) */}
      <section className="bg-surface-dark py-20 md:py-32">
        <div className="mx-auto max-w-3xl px-6 text-center lg:px-8">
          <p className="text-overline font-medium uppercase text-mint/80">
            One of a Kind
          </p>
          <h2 className="mt-4 text-heading-1 font-medium text-cream">
            Commission a Custom Piece
          </h2>
          <p className="mt-6 text-base leading-relaxed text-cream/80">
            Send us photos of your pet. We will sculpt, carve, or mold a
            keepsake that captures their unique spirit. Every piece is
            handcrafted to order.
          </p>
          <div className="mt-10">
            <Link href="/custom-order">
              <Button size="lg">Start Your Custom Order</Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
