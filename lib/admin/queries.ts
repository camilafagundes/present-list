import { createClient } from "@/lib/supabase/server";
import type { GiftStatus, ReservationStatus } from "@/lib/types/database";
import {
  effectiveStatus,
  type AdminReservation,
  type DashboardStats,
  type ReservationSort,
  type ReservationStatusFilter,
} from "@/lib/admin/types";

type StatsRow = {
  gifts_total: number;
  gifts_available: number;
  gifts_reserved: number;
  gifts_acquired: number;
  gifts_inactive: number;
  acquisition_rate: number | string;
  reservations_active: number;
  reservations_expiring_soon: number;
  reservations_expired: number;
};

/** Indicadores do painel em uma unica chamada (respeita autenticacao + RLS). */
export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_dashboard_stats");
  if (error) throw new Error("Falha ao carregar indicadores.");

  const row = (data as StatsRow[] | null)?.[0];
  if (!row) throw new Error("Indicadores indisponiveis.");

  return {
    giftsTotal: row.gifts_total,
    giftsAvailable: row.gifts_available,
    giftsReserved: row.gifts_reserved,
    giftsAcquired: row.gifts_acquired,
    giftsInactive: row.gifts_inactive,
    acquisitionRate: Number(row.acquisition_rate),
    reservationsActive: row.reservations_active,
    reservationsExpiringSoon: row.reservations_expiring_soon,
    reservationsExpired: row.reservations_expired,
  };
}

type GiftEmbed = { title: string; slug: string; status: GiftStatus };

type ReservationRow = {
  id: string;
  gift_id: string;
  guest_name: string | null;
  status: ReservationStatus;
  reserved_at: string;
  expires_at: string;
  redirected_at: string | null;
  confirmed_at: string | null;
  cancelled_at: string | null;
  gifts: GiftEmbed | GiftEmbed[] | null;
};

function embedGift(gifts: ReservationRow["gifts"]): GiftEmbed | null {
  if (!gifts) return null;
  return Array.isArray(gifts) ? (gifts[0] ?? null) : gifts;
}

export type ReservationQuery = {
  status: ReservationStatusFilter;
  q: string;
  sort: ReservationSort;
};

/**
 * Lista reservas para o admin (RLS garante acesso apenas a administradores).
 * Filtro por status considera a expiracao lazy; a busca por texto (presente /
 * nome do visitante) e aplicada no servidor sobre o resultado ja filtrado.
 */
export async function getReservations(
  query: ReservationQuery,
): Promise<AdminReservation[]> {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  let builder = supabase
    .from("reservations")
    .select(
      "id, gift_id, guest_name, status, reserved_at, expires_at, redirected_at, confirmed_at, cancelled_at, gifts(title, slug, status)",
    );

  switch (query.status) {
    case "active":
      builder = builder.eq("status", "active").gt("expires_at", nowIso);
      break;
    case "confirmed":
      builder = builder.eq("status", "confirmed");
      break;
    case "cancelled":
      builder = builder.eq("status", "cancelled");
      break;
    case "expired":
      // Expiradas explicitas OU ativas ja vencidas (expiracao lazy).
      builder = builder.or(
        `status.eq.expired,and(status.eq.active,expires_at.lte.${nowIso})`,
      );
      break;
    case "all":
    default:
      break;
  }

  const { data, error } = await builder.order("reserved_at", {
    ascending: query.sort === "oldest",
  });
  if (error) throw new Error("Falha ao carregar reservas.");

  const rows = (data as ReservationRow[] | null) ?? [];

  const mapped: AdminReservation[] = rows.map((r) => {
    const gift = embedGift(r.gifts);
    return {
      id: r.id,
      giftId: r.gift_id,
      giftTitle: gift?.title ?? "(presente removido)",
      giftSlug: gift?.slug ?? "",
      giftStatus: gift?.status ?? "inactive",
      guestName: r.guest_name,
      status: r.status,
      effectiveStatus: effectiveStatus(r.status, r.expires_at),
      reservedAt: r.reserved_at,
      expiresAt: r.expires_at,
      redirectedAt: r.redirected_at,
      confirmedAt: r.confirmed_at,
      cancelledAt: r.cancelled_at,
    };
  });

  const term = query.q.trim().toLowerCase();
  if (!term) return mapped;
  return mapped.filter(
    (r) =>
      r.giftTitle.toLowerCase().includes(term) ||
      (r.guestName?.toLowerCase().includes(term) ?? false),
  );
}

export type AdminSiteSettings = {
  id: string;
  siteTitle: string | null;
  introduction: string | null;
  reservationMinutes: number | null;
  showPrices: boolean;
  showAcquiredGifts: boolean;
  privacyNotice: string | null;
};

type SettingsRow = {
  id: string;
  site_title: string | null;
  introduction: string | null;
  reservation_minutes: number | null;
  show_prices: boolean | null;
  show_acquired_gifts: boolean | null;
  privacy_notice: string | null;
};

/** Le a configuracao unica do site para edicao no admin. */
export async function getAdminSiteSettings(): Promise<AdminSiteSettings | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select(
      "id, site_title, introduction, reservation_minutes, show_prices, show_acquired_gifts, privacy_notice",
    )
    .limit(1)
    .maybeSingle<SettingsRow>();

  if (error) throw new Error("Falha ao carregar configuracoes.");
  if (!data) return null;

  return {
    id: data.id,
    siteTitle: data.site_title,
    introduction: data.introduction,
    reservationMinutes: data.reservation_minutes,
    showPrices: data.show_prices ?? false,
    showAcquiredGifts: data.show_acquired_gifts ?? true,
    privacyNotice: data.privacy_notice,
  };
}
