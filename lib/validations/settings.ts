import { z } from "zod";

const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z
      .string()
      .trim()
      .max(max, { message: `Máximo de ${max} caracteres.` })
      .nullable()
      .optional(),
  );

/**
 * Validacao das configuracoes do site. MVP: coleta de dados do visitante fica
 * fixada em "so nome, opcional" — sem flags de coleta (collect/require) aqui.
 */
export const siteSettingsSchema = z.object({
  siteTitle: optionalText(120),
  introduction: optionalText(2000),
  privacyNotice: optionalText(2000),
  reservationMinutes: z.coerce
    .number({ message: "Informe um número de minutos." })
    .int({ message: "Use um número inteiro de minutos." })
    .positive({ message: "O prazo deve ser maior que zero." })
    .max(43200, { message: "Use no máximo 43200 minutos (30 dias)." }),
  showPrices: z.coerce.boolean(),
  showAcquiredGifts: z.coerce.boolean(),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;
