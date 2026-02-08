import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductGrid } from "@/components/products/ProductGrid";
import { CategoryFilter } from "@/components/products/CategoryFilter";
import type { Product, Category } from "@/lib/types";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Browse our collection of handcrafted pet-themed statues, keychains, and lamps.",
};

async function getProducts(
  category?: string,
): Promise<{ products: Product[]; total: number }> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    const res = await fetch(`${baseUrl}/api/products?${params.toString()}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return { products: [], total: 0 };
    return res.json();
  } catch {
    return { products: [], total: 0 };
  }
}

async function getCategories(): Promise<Category[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/categories`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.categories ?? [];
  } catch {
    return [];
  }
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: { category?: string };
}) {
  const [{ products }, categories] = await Promise.all([
    getProducts(searchParams.category),
    getCategories(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <h1 className="text-3xl font-medium tracking-brand text-text-primary sm:text-4xl">
        Our Collection
      </h1>
      <p className="mt-3 text-text-secondary">
        Handcrafted pet-themed keepsakes, each made with care.
      </p>

      <div className="mt-8">
        <Suspense fallback={null}>
          <CategoryFilter categories={categories} />
        </Suspense>
      </div>

      <div className="mt-8">
        <ProductGrid products={products} />
      </div>
    </div>
  );
}
