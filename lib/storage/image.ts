/**
 * Regras de imagem do bucket gift-images.
 * Aceita apenas JPEG/PNG/WEBP ate ~5 MB. Nomes gerados de forma unica (nunca
 * o nome original enviado pelo usuario).
 */
export const ALLOWED_IMAGE_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIME)[number];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // ~5 MB

export const IMAGE_FOLDER = "gifts";

const EXT_BY_MIME: Record<AllowedImageMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type FileMeta = { type: string; size: number };

export type ImageValidation = { ok: true } | { ok: false; error: string };

/** Valida MIME e tamanho de um arquivo de imagem. */
export function validateImageFile(file: FileMeta): ImageValidation {
  if (!ALLOWED_IMAGE_MIME.includes(file.type as AllowedImageMime)) {
    return {
      ok: false,
      error: "Formato inválido. Envie uma imagem JPEG, PNG ou WEBP.",
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: "Arquivo vazio ou inválido." };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "A imagem deve ter no máximo 5 MB." };
  }
  return { ok: true };
}

export function extensionForMime(mime: string): string | null {
  return EXT_BY_MIME[mime as AllowedImageMime] ?? null;
}

/**
 * Gera um nome de objeto unico dentro do bucket (não usa o nome original).
 * Ex.: "gifts/3f2b...c9.webp".
 */
export function buildImageObjectName(mime: string, uuid: string): string {
  const ext = extensionForMime(mime);
  if (!ext) throw new Error("MIME não suportado.");
  return `${IMAGE_FOLDER}/${uuid}.${ext}`;
}
