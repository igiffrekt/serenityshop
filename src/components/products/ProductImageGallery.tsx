"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { ProductImage } from "@/lib/types";

interface ProductImageGalleryProps {
  images: ProductImage[];
  productName: string;
}

export function ProductImageGallery({
  images,
  productName,
}: ProductImageGalleryProps) {
  const [selected, setSelected] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-lg bg-mint/20 text-text-muted">
        No images available
      </div>
    );
  }

  const main = images[selected];

  return (
    <div>
      {/* Main image */}
      <div className="relative aspect-square overflow-hidden rounded-lg bg-white">
        <Image
          src={main.url}
          alt={main.alt || `${productName} - image ${selected + 1}`}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 60vw"
          priority
        />
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="mt-4 flex gap-3 overflow-x-auto pb-2" role="group" aria-label="Product image thumbnails">
          {images.map((img, index) => (
            <button
              key={img.id}
              onClick={() => setSelected(index)}
              aria-label={`View image ${index + 1}`}
              aria-current={index === selected ? "true" : undefined}
              className={cn(
                "relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 transition-colors duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
                index === selected
                  ? "border-sage"
                  : "border-transparent hover:border-muted-gold",
              )}
            >
              <Image
                src={img.url}
                alt={img.alt || `${productName} thumbnail ${index + 1}`}
                fill
                className="object-cover"
                sizes="64px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
