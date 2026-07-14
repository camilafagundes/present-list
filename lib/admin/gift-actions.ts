"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createServerActionClient } from "@/lib/supabase/server-action";
import {
  adminFailure,
  mapAdminError,
  type AdminActionResult,
} from "@/lib/admin/errors";
import { giftSchema } from "@/lib/validations/gift";
import {
  buildImageObjectName,
  validateImageFile,
} from "@/lib/storage/image";

const BUCKET = "gift-images";
const uuidSchema = z.string().uuid();

/** Confirma que a categoria existe antes de vincular (além da FK). */
async function categoryExists(
  supabase: Awaited<ReturnType<typeof createServerActionClient>>,
  categoryId: string | null | undefined,
): Promise<boolean> {
  if (!categoryId) return true;
  const { data } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .maybeSingle();
  return Boolean(data);
}

function revalidateAll() {
  revalidatePath("/admin/presentes");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/presente/[slug]", "page");
}

async function removeImage(path: string | null | undefined) {
  if (!path) return;
  try {
    const supabase = await createServerActionClient();
    await supabase.storage.from(BUCKET).remove([path]);
  } catch {
    // Falha ao remover imagem antiga nao deve derrubar a operacao principal.
  }
}

export type UploadResult =
  | { ok: true; path: string }
  | { ok: false; message: string };

/**
 * Faz upload de uma imagem para o bucket gift-images. Valida MIME e tamanho no
 * servidor e gera um nome unico (nunca o nome original). NAO remove imagens
 * antigas: a substituicao so apaga a anterior depois de salvar o presente.
 */
export async function uploadGiftImageAction(
  formData: FormData,
): Promise<UploadResult> {
  await requireAdmin();

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, message: "Nenhum arquivo enviado." };
  }

  const check = validateImageFile({ type: file.type, size: file.size });
  if (!check.ok) return { ok: false, message: check.error };

  const objectName = buildImageObjectName(file.type, randomUUID());

  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(objectName, file, { contentType: file.type, upsert: false });
    if (error) return { ok: false, message: "Falha no upload da imagem." };
    return { ok: true, path: objectName };
  } catch {
    return { ok: false, message: "Falha no upload da imagem." };
  }
}

export async function createGiftAction(
  input: unknown,
): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = giftSchema.safeParse(input);
  if (!parsed.success) return adminFailure("invalid");
  const g = parsed.data;

  try {
    const supabase = await createServerActionClient();
    if (!(await categoryExists(supabase, g.categoryId))) {
      return adminFailure("invalid");
    }
    const { error } = await supabase.from("gifts").insert({
      title: g.title,
      slug: g.slug,
      description: g.description ?? null,
      category_id: g.categoryId ?? null,
      estimated_price: g.estimatedPrice,
      purchase_url: g.purchaseUrl,
      display_order: g.displayOrder,
      status: g.status,
      is_active: g.isActive,
      image_path: g.imagePath ?? null,
    });

    if (error) {
      if (error.code === "23505") return adminFailure("conflict");
      if (error.code === "23503") return adminFailure("invalid"); // categoria inexistente
      return adminFailure("unknown");
    }
    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export async function updateGiftAction(
  id: string,
  input: unknown,
  previousImagePath: string | null,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return adminFailure("invalid");
  const parsed = giftSchema.safeParse(input);
  if (!parsed.success) return adminFailure("invalid");
  const g = parsed.data;

  try {
    const supabase = await createServerActionClient();

    if (!(await categoryExists(supabase, g.categoryId))) {
      return adminFailure("invalid");
    }

    // Regra: nao tornar 'available' havendo reserva ativa nao tratada.
    if (g.status === "available") {
      const { data: active } = await supabase
        .from("reservations")
        .select("id")
        .eq("gift_id", id)
        .eq("status", "active")
        .gt("expires_at", new Date().toISOString())
        .limit(1);
      if (active && active.length > 0) {
        return adminFailure("invalid_transition");
      }
    }

    const { error } = await supabase
      .from("gifts")
      .update({
        title: g.title,
        slug: g.slug,
        description: g.description ?? null,
        category_id: g.categoryId ?? null,
        estimated_price: g.estimatedPrice,
        purchase_url: g.purchaseUrl,
        display_order: g.displayOrder,
        status: g.status,
        is_active: g.isActive,
        image_path: g.imagePath ?? null,
      })
      .eq("id", id);

    if (error) {
      if (error.code === "23505") return adminFailure("conflict");
      if (error.code === "23503") return adminFailure("invalid");
      return adminFailure("unknown");
    }

    // Substituicao confirmada: remove a imagem anterior somente agora.
    if (previousImagePath && previousImagePath !== (g.imagePath ?? null)) {
      await removeImage(previousImagePath);
    }

    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export async function duplicateGiftAction(
  id: string,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return adminFailure("invalid");

  try {
    const supabase = await createServerActionClient();
    const { data: gift, error } = await supabase
      .from("gifts")
      .select(
        "title, slug, description, category_id, estimated_price, purchase_url, display_order, status",
      )
      .eq("id", id)
      .maybeSingle<{
        title: string;
        slug: string;
        description: string | null;
        category_id: string | null;
        estimated_price: number | string | null;
        purchase_url: string;
        display_order: number;
        status: string;
      }>();

    if (error || !gift) return adminFailure("not_found");

    // Slug unico para a copia; a imagem nao e copiada (evita exclusao cruzada).
    const suffix = randomUUID().slice(0, 6);
    const { error: insertError } = await supabase.from("gifts").insert({
      title: `${gift.title} (cópia)`,
      slug: `${gift.slug}-copia-${suffix}`,
      description: gift.description,
      category_id: gift.category_id,
      estimated_price: gift.estimated_price,
      purchase_url: gift.purchase_url,
      display_order: gift.display_order + 1,
      status: "available",
      is_active: false,
      image_path: null,
    });

    if (insertError) {
      if (insertError.code === "23505") return adminFailure("conflict");
      return adminFailure("unknown");
    }
    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export async function setGiftActiveAction(
  id: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return adminFailure("invalid");
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase
      .from("gifts")
      .update({ is_active: isActive })
      .eq("id", id);
    if (error) return adminFailure("unknown");
    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

/** Altera o status (inclui "arquivar" = 'inactive'); a RPC aplica as regras. */
export async function setGiftStatusAction(
  id: string,
  status: string,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return adminFailure("invalid");
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase.rpc("admin_set_gift_status", {
      p_gift_id: id,
      p_status: status,
    });
    if (error) return mapAdminError(error.code);
    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export async function moveGiftOrderAction(
  id: string,
  direction: "up" | "down",
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return adminFailure("invalid");

  try {
    const supabase = await createServerActionClient();
    const { data: current } = await supabase
      .from("gifts")
      .select("id, display_order")
      .eq("id", id)
      .maybeSingle<{ id: string; display_order: number }>();
    if (!current) return adminFailure("not_found");

    // Vizinho imediato na direcao desejada.
    const neighborQuery = supabase
      .from("gifts")
      .select("id, display_order")
      .neq("id", id);

    const { data: neighbor } =
      direction === "up"
        ? await neighborQuery
            .lte("display_order", current.display_order)
            .order("display_order", { ascending: false })
            .limit(1)
            .maybeSingle<{ id: string; display_order: number }>()
        : await neighborQuery
            .gte("display_order", current.display_order)
            .order("display_order", { ascending: true })
            .limit(1)
            .maybeSingle<{ id: string; display_order: number }>();

    if (!neighbor || neighbor.id === current.id) {
      return { ok: true }; // ja esta no extremo
    }

    // Troca as ordens. Se empatadas, desloca 1 para garantir mudanca.
    const a = current.display_order;
    const b =
      neighbor.display_order === a
        ? direction === "up"
          ? a - 1
          : a + 1
        : neighbor.display_order;

    await supabase.from("gifts").update({ display_order: b }).eq("id", current.id);
    await supabase.from("gifts").update({ display_order: a }).eq("id", neighbor.id);

    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export type DeleteGiftResult =
  | { ok: true; hardDeleted: boolean }
  | { ok: false; code: string; message: string };

export async function deleteGiftAction(
  id: string,
): Promise<DeleteGiftResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(id).success) {
    return { ok: false, code: "invalid", message: "Presente inválido." };
  }
  try {
    const supabase = await createServerActionClient();

    // Guarda a imagem para remover apenas em exclusao fisica.
    const { data: gift } = await supabase
      .from("gifts")
      .select("image_path")
      .eq("id", id)
      .maybeSingle<{ image_path: string | null }>();

    const { data, error } = await supabase.rpc("admin_delete_gift", {
      p_gift_id: id,
    });
    if (error) {
      const mapped = mapAdminError(error.code);
      return { ...mapped } as DeleteGiftResult;
    }

    const hardDeleted = Boolean(
      (data as { hard_deleted: boolean }[] | null)?.[0]?.hard_deleted,
    );
    if (hardDeleted) await removeImage(gift?.image_path ?? null);

    revalidateAll();
    return { ok: true, hardDeleted };
  } catch {
    return { ok: false, code: "unknown", message: "Falha ao excluir." };
  }
}
