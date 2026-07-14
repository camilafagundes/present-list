import { describe, expect, it } from "vitest";
import { adminFailure, mapAdminError } from "@/lib/admin/errors";

describe("mapAdminError", () => {
  it("mapeia P0001 para forbidden", () => {
    const r = mapAdminError("P0001");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("forbidden");
  });

  it("mapeia P0002 para not_found", () => {
    const r = mapAdminError("P0002");
    if (!r.ok) expect(r.code).toBe("not_found");
  });

  it("mapeia P0009 para invalid_transition", () => {
    const r = mapAdminError("P0009");
    if (!r.ok) expect(r.code).toBe("invalid_transition");
  });

  it("mapeia codigo desconhecido/ausente para unknown", () => {
    for (const code of ["ZZZ", undefined, null]) {
      const r = mapAdminError(code);
      if (!r.ok) expect(r.code).toBe("unknown");
    }
  });

  it("nunca vaza o SQLSTATE bruto na mensagem", () => {
    const r = mapAdminError("P0009");
    if (!r.ok) expect(r.message).not.toContain("P0009");
  });
});

describe("adminFailure", () => {
  it("cria falha com mensagem", () => {
    const r = adminFailure("invalid");
    expect(r).toMatchObject({ ok: false, code: "invalid" });
    if (!r.ok) expect(r.message.length).toBeGreaterThan(0);
  });
});
