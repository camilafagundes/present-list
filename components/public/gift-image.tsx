"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

/**
 * Imagem do presente com fallback acessivel. Usa next/image (os hosts remotos
 * do Supabase Storage estao configurados em next.config.ts). Em erro de
 * carregamento, exibe um placeholder.
 */
export function GiftImage({
  src,
  alt,
  sizes = "(max-width: 640px) 100vw, 33vw",
}: {
  src: string | null;
  alt: string;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showFallback = !src || failed;

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted">
      {showFallback ? (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground"
          role="img"
          aria-label={alt}
        >
          <ImageOff className="size-8" aria-hidden="true" />
          <span className="sr-only">{alt}</span>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
