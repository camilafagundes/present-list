import { z } from "zod";
import { isSafeExternalUrl } from "@/lib/catalog/url";

export const GIFT_STATUSES = [
  "available",
  "reserved",
  "acquired",
  "inactive",
] as const;

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Normaliza um texto em slug (a-z, 0-9 e hifens). */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().max(max).nullable().optional(),
  );

export const giftSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: "O título é obrigatório." })
    .max(160, { message: "Máximo de 160 caracteres." }),
  slug: z
    .string()
    .trim()
    .min(1, { message: "O slug é obrigatório." })
    .max(160, { message: "Máximo de 160 caracteres." })
    .regex(SLUG_RE, {
      message: "Use apenas letras minúsculas, números e hifens.",
    }),
  description: optionalText(5000),
  categoryId: z
    .preprocess(
      (v) => (typeof v === "string" && v.trim() === "" ? null : v),
      z.string().uuid({ message: "Categoria inválida." }).nullable().optional(),
    ),
  estimatedPrice: z.preprocess(
    (v) => {
      if (v === null || v === undefined || v === "") return null;
      const n = typeof v === "number" ? v : Number(v);
      return Number.isNaN(n) ? v : n;
    },
    z
      .number({ message: "Informe um valor numérico." })
      .min(0, { message: "O preço não pode ser negativo." })
      .max(99999999.99, { message: "Valor muito alto." })
      .nullable(),
  ),
  purchaseUrl: z
    .string()
    .trim()
    .min(1, { message: "A URL de compra é obrigatória." })
    .refine((v) => isSafeExternalUrl(v), {
      message: "A URL deve começar com https://",
    }),
  displayOrder: z.coerce
    .number({ message: "Ordem inválida." })
    .int({ message: "Use um número inteiro." })
    .min(0, { message: "A ordem não pode ser negativa." }),
  status: z.enum(GIFT_STATUSES, { message: "Status inválido." }),
  isActive: z.coerce.boolean(),
  imagePath: optionalText(400),
});

export type GiftInput = z.infer<typeof giftSchema>;
