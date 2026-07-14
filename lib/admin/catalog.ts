import { createClient } from "@/lib/supabase/server";
import type { Category, Gift, GiftStatus } from "@/lib/types/database";

const GIFT_COLUMNS =
  "id, title, slug, description, image_path, purchase_url, estimated_price, category_id, status, display_order, is_active";

export type AdminGiftListItem = {
  id: string;
  title: string;
  slug: string;
  status: GiftStatus;
  isActive: boolean;
  displayOrder: number;
  estimatedPrice: number | string | null;
  imagePath: string | null;
  categoryName: string | null;
};

export type AdminGiftsResult = {
  items: AdminGiftListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

type ListRow = {
  id: string;
  title: string;
  slug: string;
  status: GiftStatus;
  is_active: boolean;
  display_order: number;
  estimated_price: number | string | null;
  image_path: string | null;
  categories: { name: string } | { name: string }[] | null;
};

function categoryName(c: ListRow["categories"]): string | null {
  if (!c) return null;
  const first = Array.isArray(c) ? c[0] : c;
  return first?.name ?? null;
}

export const GIFTS_PAGE_SIZE = 10;

/** Lista paginada de presentes para o admin (inclui inativos). RLS: admin. */
export async function getAdminGifts(params: {
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<AdminGiftsResult> {
  const supabase = await createClient();
  const pageSize = params.pageSize ?? GIFTS_PAGE_SIZE;
  const page = Math.max(1, params.page ?? 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("gifts")
    .select(
      "id, title, slug, status, is_active, display_order, estimated_price, image_path, categories(name)",
      { count: "exact" },
    );

  const term = params.q?.trim();
  if (term) {
    query = query.or(`title.ilike.%${term}%,slug.ilike.%${term}%`);
  }

  const { data, error, count } = await query
    .order("display_order", { ascending: true })
    .order("title", { ascending: true })
    .range(from, to);

  if (error) throw new Error("Falha ao carregar presentes.");

  const rows = (data as ListRow[] | null) ?? [];
  const total = count ?? 0;

  return {
    items: rows.map((r) => ({
      id: r.id,
      title: r.title,
      slug: r.slug,
      status: r.status,
      isActive: r.is_active,
      displayOrder: r.display_order,
      estimatedPrice: r.estimated_price,
      imagePath: r.image_path,
      categoryName: categoryName(r.categories),
    })),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Um presente por ID (para edicao). Retorna null se nao existir. */
export async function getAdminGiftById(id: string): Promise<Gift | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gifts")
    .select(GIFT_COLUMNS)
    .eq("id", id)
    .maybeSingle<Gift>();

  if (error) throw new Error("Falha ao carregar o presente.");
  return data;
}

/** Todas as categorias (inclui inativas), ordenadas. RLS: admin. */
export async function getAdminCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, display_order, is_active")
    .order("display_order", { ascending: true })
    .order("name", { ascending: true })
    .returns<Category[]>();

  if (error) throw new Error("Falha ao carregar categorias.");
  return data ?? [];
}
