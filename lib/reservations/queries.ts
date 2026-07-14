import { createClient } from "@/lib/supabase/server";
import type { GiftStatus, ReservationStatus } from "@/lib/types/database";

export type ReservationView = {
  status: ReservationStatus;
  expiresAt: string;
  giftTitle: string;
  giftStatus: GiftStatus;
};

type Row = {
  status: ReservationStatus;
  expires_at: string;
  gift_title: string;
  gift_status: GiftStatus;
};

/**
 * Le o estado publico de uma reserva pelo token (sem dados pessoais).
 * Retorna null quando o token nao existe. NUNCA registra o token.
 */
export async function getReservationStatus(
  token: string,
): Promise<ReservationView | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_reservation_status", {
    p_token: token,
  });

  if (error) throw new Error("Falha ao consultar a reserva.");

  const row = (data as Row[] | null)?.[0];
  if (!row) return null;

  return {
    status: row.status,
    expiresAt: row.expires_at,
    giftTitle: row.gift_title,
    giftStatus: row.gift_status,
  };
}
