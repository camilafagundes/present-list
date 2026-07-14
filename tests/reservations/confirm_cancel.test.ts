/**
 * Testes de integracao das funcoes de confirmacao/cancelamento por token.
 *
 * Exercitam confirm_reservation, cancel_reservation e get_reservation_status
 * contra o Postgres do projeto (fonte da verdade). Cobrem:
 *   - confirmacao valida (presente -> acquired);
 *   - token invalido/inexistente;
 *   - token ja usado (confirmar duas vezes);
 *   - reserva expirada;
 *   - cancelamento valido (presente -> available);
 *   - tentativa de cancelar compra ja confirmada.
 *
 * Requer Postgres acessivel (Supabase local na 54322 por padrao; configure
 * SUPABASE_DB_URL para outro alvo). Sem banco, a suite e ignorada.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Client } from "pg";
import { randomUUID } from "node:crypto";

const DB_URL =
  process.env.SUPABASE_DB_URL ??
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

const GIFT_SLUG = "assistente-inteligente";

async function databaseReachable(): Promise<boolean> {
  const probe = new Client({
    connectionString: DB_URL,
    connectionTimeoutMillis: 2000,
  });
  try {
    await probe.connect();
    await probe.end();
    return true;
  } catch {
    return false;
  }
}

const dbAvailable = await databaseReachable();

describe.skipIf(!dbAvailable)("confirm/cancel por token", () => {
  let db: Client;
  let giftId: string;

  beforeAll(async () => {
    db = new Client({ connectionString: DB_URL });
    await db.connect();

    const { rows } = await db.query<{ id: string }>(
      "select id from public.gifts where slug = $1",
      [GIFT_SLUG],
    );
    if (rows.length === 0) {
      throw new Error(
        `Presente de seed '${GIFT_SLUG}' nao encontrado. Rode 'supabase db reset'.`,
      );
    }
    giftId = rows[0].id;
  });

  afterAll(async () => {
    if (db) await db.end();
  });

  beforeEach(async () => {
    // Estado deterministico: sem reservas e presente disponivel.
    await db.query("delete from public.reservations where gift_id = $1", [
      giftId,
    ]);
    await db.query("update public.gifts set status = 'available' where id = $1", [
      giftId,
    ]);
  });

  async function reserve(): Promise<string> {
    const { rows } = await db.query<{ confirmation_token: string }>(
      "select confirmation_token from public.reserve_gift($1, $2)",
      [giftId, "Convidada"],
    );
    return rows[0].confirmation_token;
  }

  it("confirmacao valida: presente vira acquired", async () => {
    const token = await reserve();
    const { rows } = await db.query<{ status: string }>(
      "select status from public.confirm_reservation($1)",
      [token],
    );
    expect(rows[0].status).toBe("confirmed");

    const gift = await db.query<{ status: string }>(
      "select status from public.gifts where id = $1",
      [giftId],
    );
    expect(gift.rows[0].status).toBe("acquired");
  });

  it("token invalido/inexistente e rejeitado", async () => {
    await expect(
      db.query("select status from public.confirm_reservation($1)", [
        randomUUID(),
      ]),
    ).rejects.toMatchObject({ code: "P0002" });
  });

  it("token ja usado nao pode ser confirmado de novo", async () => {
    const token = await reserve();
    await db.query("select status from public.confirm_reservation($1)", [token]);
    await expect(
      db.query("select status from public.confirm_reservation($1)", [token]),
    ).rejects.toMatchObject({ code: "P0006" });
  });

  it("reserva expirada nao confirma e libera o presente", async () => {
    const token = await reserve();
    await db.query(
      "update public.reservations set expires_at = now() - interval '1 minute' where confirmation_token = $1",
      [token],
    );
    await expect(
      db.query("select status from public.confirm_reservation($1)", [token]),
    ).rejects.toMatchObject({ code: "P0007" });

    const gift = await db.query<{ status: string }>(
      "select status from public.gifts where id = $1",
      [giftId],
    );
    expect(gift.rows[0].status).toBe("available");

    // get_reservation_status reporta 'expired' para reserva ativa vencida.
    const status = await db.query<{ status: string }>(
      "select status from public.get_reservation_status($1)",
      [token],
    );
    expect(status.rows[0].status).toBe("expired");
  });

  it("cancelamento valido: presente volta a available", async () => {
    const token = await reserve();
    const { rows } = await db.query<{ status: string }>(
      "select status from public.cancel_reservation($1)",
      [token],
    );
    expect(rows[0].status).toBe("cancelled");

    const gift = await db.query<{ status: string }>(
      "select status from public.gifts where id = $1",
      [giftId],
    );
    expect(gift.rows[0].status).toBe("available");
  });

  it("nao permite cancelar compra ja confirmada", async () => {
    const token = await reserve();
    await db.query("select status from public.confirm_reservation($1)", [token]);
    await expect(
      db.query("select status from public.cancel_reservation($1)", [token]),
    ).rejects.toMatchObject({ code: "P0008" });

    const gift = await db.query<{ status: string }>(
      "select status from public.gifts where id = $1",
      [giftId],
    );
    expect(gift.rows[0].status).toBe("acquired");
  });

  it("get_reservation_status nao expoe dados pessoais", async () => {
    const token = await reserve();
    const { fields } = await db.query(
      "select * from public.get_reservation_status($1)",
      [token],
    );
    const columns = fields.map((f) => f.name);
    expect(columns).not.toContain("guest_name");
    expect(columns).not.toContain("guest_email");
    expect(columns).not.toContain("guest_phone");
    expect(columns).toContain("status");
    expect(columns).toContain("gift_title");
  });
});
