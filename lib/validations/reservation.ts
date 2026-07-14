import { z } from "zod";

/**
 * MVP: o unico dado coletado do visitante e o nome, e ele e OPCIONAL.
 * String vazia e normalizada para `undefined`.
 */
export const reserveInputSchema = z.object({
  giftId: z.string().uuid({ message: "Presente invalido." }),
  name: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z
      .string()
      .trim()
      .min(1, { message: "Informe um nome valido ou deixe em branco." })
      .max(120, { message: "O nome deve ter no maximo 120 caracteres." })
      .optional(),
  ),
});

export type ReserveInput = z.infer<typeof reserveInputSchema>;

/** Token de confirmacao/cancelamento (UUID). */
export const reservationTokenSchema = z
  .string()
  .uuid({ message: "Token invalido." });

export function isValidReservationToken(token: string): boolean {
  return reservationTokenSchema.safeParse(token).success;
}
