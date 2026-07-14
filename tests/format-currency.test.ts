import { describe, expect, it } from "vitest";
import { formatCurrency } from "@/lib/catalog/format";

describe("formatCurrency", () => {
  it("formata numeros em BRL", () => {
    const out = formatCurrency(1234.5);
    expect(out).toBeTruthy();
    expect(out).toContain("R$");
    // Usa separador de milhar/decimal pt-BR.
    expect(out).toContain("1.234,50");
  });

  it("aceita string numerica (numeric do PostgREST)", () => {
    const out = formatCurrency("99.90");
    expect(out).toContain("99,90");
  });

  it("retorna null para valores ausentes ou vazios", () => {
    expect(formatCurrency(null)).toBeNull();
    expect(formatCurrency(undefined)).toBeNull();
    expect(formatCurrency("")).toBeNull();
  });

  it("retorna null para valores nao numericos", () => {
    expect(formatCurrency("abc")).toBeNull();
  });

  it("formata zero corretamente", () => {
    const out = formatCurrency(0);
    expect(out).toContain("0,00");
  });
});
