import { describe, expect, it } from "vitest";
import {
  isValidReservationToken,
  reserveInputSchema,
} from "@/lib/validations/reservation";

const VALID_UUID = "123e4567-e89b-12d3-a456-426614174000";

describe("reserveInputSchema", () => {
  it("aceita giftId valido sem nome (nome opcional)", () => {
    const parsed = reserveInputSchema.safeParse({ giftId: VALID_UUID });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.name).toBeUndefined();
  });

  it("normaliza nome vazio/espacos para undefined", () => {
    const parsed = reserveInputSchema.safeParse({
      giftId: VALID_UUID,
      name: "   ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.name).toBeUndefined();
  });

  it("faz trim de um nome valido", () => {
    const parsed = reserveInputSchema.safeParse({
      giftId: VALID_UUID,
      name: "  Maria  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.name).toBe("Maria");
  });

  it("rejeita giftId que nao e UUID", () => {
    const parsed = reserveInputSchema.safeParse({ giftId: "nao-e-uuid" });
    expect(parsed.success).toBe(false);
  });

  it("rejeita nome acima de 120 caracteres", () => {
    const parsed = reserveInputSchema.safeParse({
      giftId: VALID_UUID,
      name: "a".repeat(121),
    });
    expect(parsed.success).toBe(false);
  });
});

describe("isValidReservationToken", () => {
  it("aceita UUID valido", () => {
    expect(isValidReservationToken(VALID_UUID)).toBe(true);
  });

  it("rejeita string vazia e valores malformados", () => {
    expect(isValidReservationToken("")).toBe(false);
    expect(isValidReservationToken("abc")).toBe(false);
    expect(isValidReservationToken("123")).toBe(false);
  });
});
