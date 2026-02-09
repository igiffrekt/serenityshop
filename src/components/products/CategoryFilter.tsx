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
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
      <button
        onClick={() => handleFilter("")}
        className={cn(
          "rounded-full px-4 py-1.5 text-[13px] font-medium tracking-wide transition-all duration-300 border",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2",
          !active
            ? "bg-mint/80 text-text-on-mint border-mint shadow-md shadow-mint/20 backdrop-blur-sm"
            : "bg-white/60 text-text-secondary border-white/50 hover:bg-white/80 hover:shadow-sm backdrop-blur-sm",
        )}
      >
        All
      </button>
      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => handleFilter(cat.slug)}
          className={cn(
            "rounded-full px-4 py-1.5 text-[13px] font-medium tracking-wide transition-all duration-300 border",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2",
            active === cat.slug
              ? "bg-mint/80 text-text-on-mint border-mint shadow-md shadow-mint/20 backdrop-blur-sm"
              : "bg-white/60 text-text-secondary border-white/50 hover:bg-white/80 hover:shadow-sm backdrop-blur-sm",
          )}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
