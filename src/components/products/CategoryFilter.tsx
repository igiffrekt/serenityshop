"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import type { Category } from "@/lib/types";

interface CategoryFilterProps {
  categories: Category[];
}

export function CategoryFilter({ categories }: CategoryFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const active = searchParams.get("category") || "";

  function handleFilter(slug: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (slug) {
      params.set("category", slug);
    } else {
      params.delete("category");
    }
    router.push(`/products?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap gap-3" role="group" aria-label="Filter by category">
      <button
        onClick={() => handleFilter("")}
        className={cn(
          "rounded-full px-5 py-2 text-sm font-medium tracking-wider transition-colors duration-200",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
          !active
            ? "bg-mint text-text-on-mint"
            : "border border-muted-gold text-text-secondary hover:border-sage hover:text-text-primary",
        )}
      >
        All
      </button>
      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => handleFilter(cat.slug)}
          className={cn(
            "rounded-full px-5 py-2 text-sm font-medium tracking-wider transition-colors duration-200",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
            active === cat.slug
              ? "bg-mint text-text-on-mint"
              : "border border-muted-gold text-text-secondary hover:border-sage hover:text-text-primary",
          )}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
