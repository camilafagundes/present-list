import type { GiftStatus, ReservationStatus } from "@/lib/types/database";

export type DashboardStats = {
  giftsTotal: number;
  giftsAvailable: number;
  giftsReserved: number;
  giftsAcquired: number;
  giftsInactive: number;
  acquisitionRate: number;
  reservationsActive: number;
  reservationsExpiringSoon: number;
  reservationsExpired: number;
};

/** Status de exibicao: reserva 'active' ja vencida aparece como 'expired'. */
export type EffectiveReservationStatus = ReservationStatus;

export type AdminReservation = {
  id: string;
  giftId: string;
  giftTitle: string;
  giftSlug: string;
  giftStatus: GiftStatus;
  guestName: string | null;
  status: ReservationStatus;
  effectiveStatus: EffectiveReservationStatus;
  reservedAt: string;
  expiresAt: string;
  redirectedAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
};

export type ReservationStatusFilter =
  | "all"
  | "active"
  | "confirmed"
  | "cancelled"
  | "expired";

export type ReservationSort = "recent" | "oldest";

/** Deriva o status efetivo considerando a expiracao lazy. */
export function effectiveStatus(
  status: ReservationStatus,
  expiresAt: string,
): EffectiveReservationStatus {
  if (status === "active" && new Date(expiresAt).getTime() <= Date.now()) {
    return "expired";
  }
  return status;
}
