import { describe, expect, it } from "vitest";
import { categorySchema } from "@/lib/validations/category";

const base = { name: "Cozinha", slug: "cozinha", displayOrder: "1", isActive: true };

describe("categorySchema", () => {
  it("aceita categoria válida e coage a ordem", () => {
    const parsed = categorySchema.safeParse(base);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.displayOrder).toBe(1);
  });

  it("exige nome e slug", () => {
    expect(categorySchema.safeParse({ ...base, name: "" }).success).toBe(false);
    expect(categorySchema.safeParse({ ...base, slug: "" }).success).toBe(false);
  });

  it("valida o formato do slug", () => {
    expect(categorySchema.safeParse({ ...base, slug: "Com Espaço" }).success).toBe(
      false,
    );
  });

  it("rejeita ordem negativa", () => {
    expect(categorySchema.safeParse({ ...base, displayOrder: "-1" }).success).toBe(
      false,
    );
  });
});
