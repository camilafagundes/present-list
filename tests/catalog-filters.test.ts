import { describe, expect, it } from "vitest";
import { parseCatalogFilters } from "@/lib/catalog/filters";

describe("parseCatalogFilters", () => {
  it("retorna defaults seguros para params vazios", () => {
    expect(parseCatalogFilters({})).toEqual({
      q: "",
      category: null,
      status: "all",
      sort: "default",
    });
  });

  it("preserva busca, categoria e filtros validos", () => {
    expect(
      parseCatalogFilters({
        q: "  panelas  ",
        category: "cozinha",
        status: "available",
        sort: "price-asc",
      }),
    ).toEqual({
      q: "panelas",
      category: "cozinha",
      status: "available",
      sort: "price-asc",
    });
  });

  it("rejeita status e sort invalidos (fallback)", () => {
    expect(parseCatalogFilters({ status: "vendido", sort: "hack" }).status).toBe(
      "all",
    );
    expect(parseCatalogFilters({ sort: "hack" }).sort).toBe("default");
  });

  it("normaliza categoria vazia para null", () => {
    expect(parseCatalogFilters({ category: "  " }).category).toBeNull();
  });
});
