"use server";

import { revalidatePath } from "next/cache";
import { createServerActionClient } from "@/lib/supabase/server-action";
import {
  reserveInputSchema,
  reservationTokenSchema,
} from "@/lib/validations/reservation";
import { isSafeExternalUrl } from "@/lib/catalog/url";
import {
  failure,
  mapReserveError,
  type ActionResult,
  type ReserveResult,
} from "@/lib/reservations/errors";

type ReserveRow = {
  confirmation_token: string;
  expires_at: string;
  purchase_url: string;
};

/**
 * Cria uma reserva temporaria (reserve_gift). Valida entrada no servidor,
 * valida a URL da loja (apenas https) antes de expo-la e mapeia conflitos.
 * NUNCA registra o token em log/erro.
 */
export async function reserveGiftAction(input: {
  giftId: string;
  name?: string;
}): Promise<ReserveResult> {
  const parsed = reserveInputSchema.safeParse(input);
  if (!parsed.success) return failure("invalid");

  try {
    const supabase = await createServerActionClient();
    const { data, error } = await supabase.rpc("reserve_gift", {
      p_gift_id: parsed.data.giftId,
      p_guest_name: parsed.data.name ?? null,
    });

    if (error) return mapReserveError(error.code);

    const row = (data as ReserveRow[] | null)?.[0];
    if (!row) return failure("unknown");

    // Seguranca: so devolvemos a URL da loja se for https valida.
    if (!isSafeExternalUrl(row.purchase_url)) return failure("unknown");

    return {
      ok: true,
      token: row.confirmation_token,
      expiresAt: row.expires_at,
      purchaseUrl: row.purchase_url,
    };
  } catch {
    // Falha de conexao / inesperada. Sem detalhes sensiveis.
    return failure("unknown");
  }
}

/**
 * Registra que o visitante foi encaminhado a loja (mark_reservation_redirected).
 * NAO marca o presente como adquirido. NUNCA registra o token.
 */
export async function markRedirectedAction(
  token: string,
): Promise<ActionResult> {
  if (!reservationTokenSchema.safeParse(token).success) {
    return failure("invalid");
  }
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase.rpc("mark_reservation_redirected", {
      p_token: token,
    });
    if (error) return mapReserveError(error.code);
    return { ok: true };
  } catch {
    return failure("unknown");
  }
}

/**
 * Confirma a compra (confirm_reservation): presente passa a `acquired`.
 */
export async function confirmReservationAction(
  token: string,
): Promise<ActionResult> {
  if (!reservationTokenSchema.safeParse(token).success) {
    return failure("invalid");
  }
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase.rpc("confirm_reservation", {
      p_token: token,
    });
    if (error) return mapReserveError(error.code);
    // Atualiza o cartao em toda a interface (catalogo + detalhe), sem Realtime.
    revalidatePath("/");
    revalidatePath("/presente/[slug]", "page");
    return { ok: true };
  } catch {
    return failure("unknown");
  }
}

/**
 * Cancela uma reserva ativa (cancel_reservation): presente volta a `available`.
 */
export async function cancelReservationAction(
  token: string,
): Promise<ActionResult> {
  if (!reservationTokenSchema.safeParse(token).success) {
    return failure("invalid");
  }
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase.rpc("cancel_reservation", {
      p_token: token,
    });
    if (error) return mapReserveError(error.code);
    revalidatePath("/");
    revalidatePath("/presente/[slug]", "page");
    return { ok: true };
  } catch {
    return failure("unknown");
  }
}
