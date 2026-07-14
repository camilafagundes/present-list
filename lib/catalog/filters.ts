export type StatusFilter = "all" | "available" | "reserved" | "acquired";
export type SortKey = "default" | "name" | "price-asc" | "price-desc";

export type CatalogFilters = {
  q: string;
  category: string | null;
  status: StatusFilter;
  sort: SortKey;
};

export const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos os status" },
  { value: "available", label: "Disponível" },
  { value: "reserved", label: "Reservado" },
  { value: "acquired", label: "Adquirido" },
];

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "default", label: "Ordem sugerida" },
  { value: "name", label: "Nome (A–Z)" },
  { value: "price-asc", label: "Menor preço" },
  { value: "price-desc", label: "Maior preço" },
];

type RawSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

const STATUS_VALUES = new Set<StatusFilter>([
  "all",
  "available",
  "reserved",
  "acquired",
]);
const SORT_VALUES = new Set<SortKey>(["default", "name", "price-asc", "price-desc"]);

/** Normaliza os searchParams em filtros validados (defaults seguros). */
export function parseCatalogFilters(params: RawSearchParams): CatalogFilters {
  const status = first(params.status) as StatusFilter;
  const sort = first(params.sort) as SortKey;
  const category = first(params.category);

  return {
    q: first(params.q),
    category: category === "" ? null : category,
    status: STATUS_VALUES.has(status) ? status : "all",
    sort: SORT_VALUES.has(sort) ? sort : "default",
  };
}
