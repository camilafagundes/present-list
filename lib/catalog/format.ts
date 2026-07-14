/**
 * Formata um valor monetario. Valores numericos podem chegar como string
 * (colunas numeric do PostgREST), por isso a coercao defensiva.
 */
export function formatCurrency(
  value: number | string | null | undefined,
  locale = "pt-BR",
  currency = "BRL",
): string | null {
  if (value === null || value === undefined || value === "") return null;
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return null;
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(
    numeric,
  );
}
