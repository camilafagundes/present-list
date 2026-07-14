"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createServerActionClient } from "@/lib/supabase/server-action";
import {
  adminFailure,
  mapAdminError,
  type AdminActionResult,
} from "@/lib/admin/errors";
import { siteSettingsSchema } from "@/lib/validations/settings";

const uuidSchema = z.string().uuid();

function revalidateCatalog() {
  // Reflete mudancas no admin e no publico (sem Realtime).
  revalidatePath("/admin");
  revalidatePath("/admin/reservas");
  revalidatePath("/");
  revalidatePath("/presente/[slug]", "page");
}

export async function adminConfirmReservationAction(
  reservationId: string,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(reservationId).success) {
    return adminFailure("invalid");
  }
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase.rpc("admin_confirm_reservation", {
      p_reservation_id: reservationId,
    });
    if (error) return mapAdminError(error.code);
    revalidateCatalog();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export async function adminCancelReservationAction(
  reservationId: string,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(reservationId).success) {
    return adminFailure("invalid");
  }
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase.rpc("admin_cancel_reservation", {
      p_reservation_id: reservationId,
    });
    if (error) return mapAdminError(error.code);
    revalidateCatalog();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export async function adminReleaseGiftAction(
  giftId: string,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(giftId).success) {
    return adminFailure("invalid");
  }
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase.rpc("admin_release_gift", {
      p_gift_id: giftId,
    });
    if (error) return mapAdminError(error.code);
    revalidateCatalog();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export async function updateSiteSettingsAction(input: {
  id: string;
  siteTitle?: string | null;
  introduction?: string | null;
  privacyNotice?: string | null;
  reservationMinutes: number | string;
  showPrices: boolean;
  showAcquiredGifts: boolean;
}): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(input.id).success) return adminFailure("invalid");

  const parsed = siteSettingsSchema.safeParse(input);
  if (!parsed.success) return adminFailure("invalid");

  try {
    const supabase = await createServerActionClient();
    // RLS restringe UPDATE em site_settings a administradores.
    const { error } = await supabase
      .from("site_settings")
      .update({
        site_title: parsed.data.siteTitle ?? null,
        introduction: parsed.data.introduction ?? null,
        privacy_notice: parsed.data.privacyNotice ?? null,
        reservation_minutes: parsed.data.reservationMinutes,
        show_prices: parsed.data.showPrices,
        show_acquired_gifts: parsed.data.showAcquiredGifts,
      })
      .eq("id", input.id);

    if (error) return adminFailure("unknown");

    revalidatePath("/admin/configuracoes");
    revalidatePath("/admin");
    revalidatePath("/");
    revalidatePath("/presente/[slug]", "page");
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}
