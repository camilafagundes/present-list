"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createServerActionClient } from "@/lib/supabase/server-action";
import { adminFailure, type AdminActionResult } from "@/lib/admin/errors";
import { categorySchema } from "@/lib/validations/category";

const uuidSchema = z.string().uuid();

function revalidateAll() {
  revalidatePath("/admin/categorias");
  revalidatePath("/admin/presentes");
  revalidatePath("/");
}

export async function createCategoryAction(
  input: unknown,
): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return adminFailure("invalid");
  const c = parsed.data;
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase.from("categories").insert({
      name: c.name,
      slug: c.slug,
      display_order: c.displayOrder,
      is_active: c.isActive,
    });
    if (error) {
      if (error.code === "23505") return adminFailure("conflict");
      return adminFailure("unknown");
    }
    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export async function updateCategoryAction(
  id: string,
  input: unknown,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return adminFailure("invalid");
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return adminFailure("invalid");
  const c = parsed.data;
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase
      .from("categories")
      .update({
        name: c.name,
        slug: c.slug,
        display_order: c.displayOrder,
        is_active: c.isActive,
      })
      .eq("id", id);
    if (error) {
      if (error.code === "23505") return adminFailure("conflict");
      return adminFailure("unknown");
    }
    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export async function setCategoryActiveAction(
  id: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return adminFailure("invalid");
  try {
    const supabase = await createServerActionClient();
    const { error } = await supabase
      .from("categories")
      .update({ is_active: isActive })
      .eq("id", id);
    if (error) return adminFailure("unknown");
    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

export async function moveCategoryOrderAction(
  id: string,
  direction: "up" | "down",
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return adminFailure("invalid");
  try {
    const supabase = await createServerActionClient();
    const { data: current } = await supabase
      .from("categories")
      .select("id, display_order")
      .eq("id", id)
      .maybeSingle<{ id: string; display_order: number }>();
    if (!current) return adminFailure("not_found");

    const base = supabase.from("categories").select("id, display_order").neq("id", id);
    const { data: neighbor } =
      direction === "up"
        ? await base
            .lte("display_order", current.display_order)
            .order("display_order", { ascending: false })
            .limit(1)
            .maybeSingle<{ id: string; display_order: number }>()
        : await base
            .gte("display_order", current.display_order)
            .order("display_order", { ascending: true })
            .limit(1)
            .maybeSingle<{ id: string; display_order: number }>();

    if (!neighbor || neighbor.id === current.id) return { ok: true };

    const a = current.display_order;
    const b =
      neighbor.display_order === a
        ? direction === "up"
          ? a - 1
          : a + 1
        : neighbor.display_order;

    await supabase.from("categories").update({ display_order: b }).eq("id", current.id);
    await supabase.from("categories").update({ display_order: a }).eq("id", neighbor.id);
    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}

/**
 * Exclui uma categoria. Regra: NAO remove categoria vinculada a presentes sem
 * tratamento explicito (o admin deve reatribuir/remover os presentes antes).
 */
export async function deleteCategoryAction(
  id: string,
): Promise<AdminActionResult> {
  await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return adminFailure("invalid");
  try {
    const supabase = await createServerActionClient();
    const { count } = await supabase
      .from("gifts")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);

    if ((count ?? 0) > 0) return adminFailure("in_use");

    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) return adminFailure("unknown");
    revalidateAll();
    return { ok: true };
  } catch {
    return adminFailure("unknown");
  }
}
