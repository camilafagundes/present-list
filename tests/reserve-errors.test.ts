import { describe, expect, it } from "vitest";
import { failure, mapReserveError } from "@/lib/reservations/errors";

describe("mapReserveError", () => {
  it("mapeia P0002 para not_found", () => {
    const r = mapReserveError("P0002");
    expect(r.ok).toBe(false);
    expect(r.code).toBe("not_found");
    expect(r.message).toBeTruthy();
  });

  it("mapeia P0003 para inactive", () => {
    expect(mapReserveError("P0003").code).toBe("inactive");
  });

  it("mapeia P0004 e P0008 para acquired", () => {
    expect(mapReserveError("P0004").code).toBe("acquired");
    expect(mapReserveError("P0008").code).toBe("acquired");
  });

  it("mapeia P0005 para conflict", () => {
    expect(mapReserveError("P0005").code).toBe("conflict");
  });

  it("mapeia P0006 e P0007 para expired", () => {
    expect(mapReserveError("P0006").code).toBe("expired");
    expect(mapReserveError("P0007").code).toBe("expired");
  });

  it("mapeia codigo desconhecido/ausente para unknown", () => {
    expect(mapReserveError("XYZ").code).toBe("unknown");
    expect(mapReserveError(undefined).code).toBe("unknown");
    expect(mapReserveError(null).code).toBe("unknown");
  });

  it("nunca vaza o SQLSTATE bruto na mensagem", () => {
    const r = mapReserveError("P0005");
    expect(r.message).not.toContain("P0005");
  });
});

describe("failure", () => {
  it("cria um resultado de falha com mensagem", () => {
    const r = failure("invalid");
    expect(r).toMatchObject({ ok: false, code: "invalid" });
    expect(r.message.length).toBeGreaterThan(0);
  });
});
