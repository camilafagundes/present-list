import { createClient } from "@/lib/supabase/server";
import type { Category, Gift, SiteSettings } from "@/lib/types/database";
import type { CatalogFilters } from "@/lib/catalog/filters";

const GIFT_COLUMNS =
  "id, title, slug, description, image_path, purchase_url, estimated_price, category_id, status, display_order, is_active";

/** Configuracoes publicas do site (registro unico). */
export async function getSiteSettings(): Promise<SiteSettings | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select(
      "site_title, introduction, reservation_minutes, show_prices, show_acquired_gifts, privacy_notice",
    )
    .limit(1)
    .maybeSingle<SiteSettings>();

  if (error) throw new Error(error.message);
  return data;
}

/** Categorias ativas, ordenadas para exibicao. */
export async function getActiveCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, display_order, is_active")
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .order("name", { ascending: true })
    .returns<Category[]>();

  if (error) throw new Error(error.message);
  return data ?? [];
}

/**
 * Presentes ativos aplicando busca, filtro de categoria/status e ordenacao.
 * `showAcquired = false` esconde adquiridos do catalogo publico.
 */
export async function getGifts(
  filters: CatalogFilters,
  showAcquired: boolean,
): Promise<Gift[]> {
  const supabase = await createClient();

  let query = supabase
    .from("gifts")
    .select(GIFT_COLUMNS)
    .eq("is_active", true);

  // Nunca listar itens inativos no catalogo publico.
  if (filters.status === "all") {
    query = query.neq("status", "inactive");
  } else {
    query = query.eq("status", filters.status);
  }

  // Esconde adquiridos quando a configuracao pede (salvo filtro explicito).
  if (!showAcquired && filters.status !== "acquired") {
    query = query.neq("status", "acquired");
  }

  if (filters.q) {
    query = query.ilike("title", `%${filters.q}%`);
  }

  if (filters.category) {
    const { data: category } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", filters.category)
      .eq("is_active", true)
      .maybeSingle<{ id: string }>();

    if (!category) return [];
    query = query.eq("category_id", category.id);
  }

  switch (filters.sort) {
    case "name":
      query = query.order("title", { ascending: true });
      break;
    case "price-asc":
      query = query.order("estimated_price", {
        ascending: true,
        nullsFirst: false,
      });
      break;
    case "price-desc":
      query = query.order("estimated_price", {
        ascending: false,
        nullsFirst: false,
      });
      break;
    default:
      query = query
        .order("display_order", { ascending: true })
        .order("title", { ascending: true });
  }

  const { data, error } = await query.returns<Gift[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** Presente ativo por slug (para a pagina de detalhe). */
export async function getGiftBySlug(slug: string): Promise<Gift | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gifts")
    .select(GIFT_COLUMNS)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle<Gift>();

  if (error) throw new Error(error.message);
  return data;
}
