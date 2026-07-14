import { describe, expect, it } from "vitest";
import { siteSettingsSchema } from "@/lib/validations/settings";

const base = {
  siteTitle: "Nossa Lista",
  introduction: "Bem-vindos",
  privacyNotice: "Coletamos apenas o nome",
  reservationMinutes: 60,
  showPrices: true,
  showAcquiredGifts: false,
};

describe("siteSettingsSchema", () => {
  it("aceita configuracao valida", () => {
    const parsed = siteSettingsSchema.safeParse(base);
    expect(parsed.success).toBe(true);
  });

  it("coage reservationMinutes vindo como string", () => {
    const parsed = siteSettingsSchema.safeParse({
      ...base,
      reservationMinutes: "120",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.reservationMinutes).toBe(120);
  });

  it("rejeita reservationMinutes nao positivo", () => {
    expect(
      siteSettingsSchema.safeParse({ ...base, reservationMinutes: 0 }).success,
    ).toBe(false);
    expect(
      siteSettingsSchema.safeParse({ ...base, reservationMinutes: -5 }).success,
    ).toBe(false);
  });

  it("rejeita reservationMinutes nao inteiro", () => {
    expect(
      siteSettingsSchema.safeParse({ ...base, reservationMinutes: 1.5 }).success,
    ).toBe(false);
  });

  it("rejeita reservationMinutes acima do teto (30 dias)", () => {
    expect(
      siteSettingsSchema.safeParse({ ...base, reservationMinutes: 43201 })
        .success,
    ).toBe(false);
  });

  it("normaliza textos vazios para null", () => {
    const parsed = siteSettingsSchema.safeParse({
      ...base,
      siteTitle: "   ",
      introduction: "",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.siteTitle).toBeNull();
      expect(parsed.data.introduction).toBeNull();
    }
  });
});
