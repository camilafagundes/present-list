/**
 * Monta a URL publica de uma imagem no bucket gift-images.
 * Retorna null quando nao ha imagem (o componente exibe um fallback).
 */
export function giftImageUrl(imagePath: string | null | undefined): string | null {
  if (!imagePath) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  const normalized = imagePath.replace(/^\/+/, "");
  return `${base}/storage/v1/object/public/gift-images/${normalized}`;
}
