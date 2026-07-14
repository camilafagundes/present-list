import { describe, expect, it } from "vitest";
import { effectiveStatus } from "@/lib/admin/types";

const future = new Date(Date.now() + 60_000).toISOString();
const past = new Date(Date.now() - 60_000).toISOString();

describe("effectiveStatus", () => {
  it("reserva ativa nao vencida continua ativa", () => {
    expect(effectiveStatus("active", future)).toBe("active");
  });

  it("reserva ativa ja vencida vira expired (expiracao lazy)", () => {
    expect(effectiveStatus("active", past)).toBe("expired");
  });

  it("mantem status finais inalterados", () => {
    expect(effectiveStatus("confirmed", past)).toBe("confirmed");
    expect(effectiveStatus("cancelled", past)).toBe("cancelled");
    expect(effectiveStatus("expired", past)).toBe("expired");
  });
});
