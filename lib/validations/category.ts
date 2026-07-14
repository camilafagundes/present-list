import { z } from "zod";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "O nome é obrigatório." })
    .max(120, { message: "Máximo de 120 caracteres." }),
  slug: z
    .string()
    .trim()
    .min(1, { message: "O slug é obrigatório." })
    .max(120, { message: "Máximo de 120 caracteres." })
    .regex(SLUG_RE, {
      message: "Use apenas letras minúsculas, números e hifens.",
    }),
  displayOrder: z.coerce
    .number({ message: "Ordem inválida." })
    .int({ message: "Use um número inteiro." })
    .min(0, { message: "A ordem não pode ser negativa." }),
  isActive: z.coerce.boolean(),
});

export type CategoryInput = z.infer<typeof categorySchema>;
