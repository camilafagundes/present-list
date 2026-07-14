import Image from "next/image";
import { ImageOff } from "lucide-react";
import { giftImageUrl } from "@/lib/catalog/images";

/** Miniatura de presente para listagens admin (next/image + fallback). */
export function AdminGiftThumbnail({
  imagePath,
  title,
}: {
  imagePath: string | null;
  title: string;
}) {
  const src = giftImageUrl(imagePath);

  return (
    <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="48px"
          className="object-cover"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center text-muted-foreground"
          aria-hidden="true"
        >
          <ImageOff className="size-4" />
        </div>
      )}
      <span className="sr-only">{title}</span>
    </div>
  );
}
