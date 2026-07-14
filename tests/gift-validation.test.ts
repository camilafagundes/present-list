import { describe, expect, it } from "vitest";
import { giftSchema, slugify } from "@/lib/validations/gift";

const base = {
  title: "Cafeteira",
  slug: "cafeteira",
  description: "",
  categoryId: "",
  estimatedPrice: "199.90",
  purchaseUrl: "https://loja.com/cafeteira",
  displayOrder: "0",
  status: "available",
  isActive: true,
  imagePath: "",
};

describe("slugify", () => {
  it("normaliza acentos, espaços e maiúsculas", () => {
    expect(slugify("Café com Leite")).toBe("cafe-com-leite");
    expect(slugify("  Jogo de Panelas!!  ")).toBe("jogo-de-panelas");
  });
});

describe("giftSchema", () => {
  it("aceita um presente válido e coage tipos", () => {
    const parsed = giftSchema.safeParse(base);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.estimatedPrice).toBe(199.9);
      expect(parsed.data.displayOrder).toBe(0);
      expect(parsed.data.categoryId).toBeNull();
      expect(parsed.data.description).toBeNull();
    }
  });

  it("exige título", () => {
    expect(giftSchema.safeParse({ ...base, title: "" }).success).toBe(false);
  });

  it("valida o formato do slug", () => {
    expect(giftSchema.safeParse({ ...base, slug: "Slug Inválido" }).success).toBe(
      false,
    );
    expect(giftSchema.safeParse({ ...base, slug: "valido-123" }).success).toBe(
      true,
    );
  });

  it("aceita apenas URL https", () => {
    expect(
      giftSchema.safeParse({ ...base, purchaseUrl: "http://loja.com" }).success,
    ).toBe(false);
    expect(
      giftSchema.safeParse({ ...base, purchaseUrl: "javascript:alert(1)" })
        .success,
    ).toBe(false);
  });

  it("rejeita preço negativo e aceita vazio como null", () => {
    expect(
      giftSchema.safeParse({ ...base, estimatedPrice: "-1" }).success,
    ).toBe(false);
    const empty = giftSchema.safeParse({ ...base, estimatedPrice: "" });
    expect(empty.success).toBe(true);
    if (empty.success) expect(empty.data.estimatedPrice).toBeNull();
  });

  it("valida status permitido", () => {
    expect(giftSchema.safeParse({ ...base, status: "vendido" }).success).toBe(
      false,
    );
    expect(giftSchema.safeParse({ ...base, status: "inactive" }).success).toBe(
      true,
    );
  });

  it("valida categoria como UUID quando informada", () => {
    expect(
      giftSchema.safeParse({ ...base, categoryId: "nao-uuid" }).success,
    ).toBe(false);
    expect(
      giftSchema.safeParse({
        ...base,
        categoryId: "123e4567-e89b-12d3-a456-426614174000",
      }).success,
    ).toBe(true);
  });
});
