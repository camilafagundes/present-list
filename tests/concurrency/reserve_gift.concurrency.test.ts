/**
 * Teste de concorrencia do coracao do sistema: reserve_gift.
 *
 * Dispara DUAS tentativas simultaneas de reservar o MESMO presente usando duas
 * conexoes independentes. Resultado exigido:
 *   - exatamente UMA sucede;
 *   - exatamente UMA e rejeitada;
 *   - resta UMA unica reserva ativa;
 *   - o presente fica com status 'reserved'.
 *
 * A garantia final e o indice unico parcial reservations(gift_id) where
 * status='active' combinado ao FOR UPDATE dentro da funcao.
 *
 * Requer um Postgres do projeto acessivel. Por padrao usa o Supabase local
 * (porta 54322). Configure SUPABASE_DB_URL para apontar para outro alvo.
 * Se o banco nao estiver acessivel, a suite e automaticamente ignorada para
 * nao quebrar `npm test` em ambientes sem banco.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client } from "pg";

const DB_URL =
  process.env.SUPABASE_DB_URL ??
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

const GIFT_SLUG = "fone-bluetooth";

async function databaseReachable(): Promise<boolean> {
  const probe = new Client({ connectionString: DB_URL, connectionTimeoutMillis: 2000 });
  try {
    await probe.connect();
    await probe.end();
    return true;
  } catch {
    return false;
  }
}

const dbAvailable = await databaseReachable();

describe.skipIf(!dbAvailable)("reserve_gift sob concorrencia", () => {
  let admin: Client;
  let giftId: string;

  beforeAll(async () => {
    admin = new Client({ connectionString: DB_URL });
    await admin.connect();

    const { rows } = await admin.query<{ id: string }>(
      "select id from public.gifts where slug = $1",
      [GIFT_SLUG],
    );
    if (rows.length === 0) {
      throw new Error(`Presente de seed '${GIFT_SLUG}' nao encontrado. Rode 'supabase db reset'.`);
    }
    giftId = rows[0].id;

    // Estado inicial deterministico: sem reservas e presente disponivel.
    await admin.query("delete from public.reservations where gift_id = $1", [giftId]);
    await admin.query("update public.gifts set status = 'available' where id = $1", [giftId]);
  });

  afterAll(async () => {
    if (admin) await admin.end();
  });

  it("uma sucede, uma e rejeitada, resta uma reserva ativa e o presente fica reserved", async () => {
    const c1 = new Client({ connectionString: DB_URL });
    const c2 = new Client({ connectionString: DB_URL });
    await Promise.all([c1.connect(), c2.connect()]);

    try {
      const attempt = (c: Client, guest: string) =>
        c.query("select confirmation_token, expires_at, purchase_url from public.reserve_gift($1, $2)", [
          giftId,
          guest,
        ]);

      // Disparo simultaneo das duas reservas do MESMO presente.
      const results = await Promise.allSettled([
        attempt(c1, "Alice"),
        attempt(c2, "Bob"),
      ]);

      const fulfilled = results.filter((r) => r.status === "fulfilled");
      const rejected = results.filter((r) => r.status === "rejected");

      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);

      const activeCount = await admin.query<{ n: number }>(
        "select count(*)::int as n from public.reservations where gift_id = $1 and status = 'active'",
        [giftId],
      );
      expect(activeCount.rows[0].n).toBe(1);

      const giftStatus = await admin.query<{ status: string }>(
        "select status from public.gifts where id = $1",
        [giftId],
      );
      expect(giftStatus.rows[0].status).toBe("reserved");
    } finally {
      await Promise.all([c1.end(), c2.end()]);
    }
  });
});
