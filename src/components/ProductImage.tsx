"use client";
import Image from "next/image";
import type { Product } from "@/lib/types";
import { useT } from "@/components/LocaleProvider";

export function ProductImage({ product, sizes, priority = false, className = "" }: { product: Product; sizes: string; priority?: boolean; className?: string }) {
  const { t } = useT();
  const src = product.images[0] ?? `/art/${product.slug}`;
  return (
    <Image
      src={src}
      alt={product.imageAlts?.[0]?.trim() || t("{name} - official Sparkthunder merchandise", { name: product.name })}
      width={1200}
      height={1200}
      sizes={sizes}
      priority={priority}
      unoptimized={!product.images[0]}
      className={`aspect-square h-auto w-full object-cover ${className}`}
    />
  );
}
