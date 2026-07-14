/**
 * Teste de concorrencia no nivel da aplicacao (supabase-js / PostgREST).
 * Complementa o teste direto em PostgreSQL (reserve_gift.concurrency.test.ts).
 *
 * Setup/teardown via conexao Postgres (deterministico); as duas reservas
 * simultaneas usam supabase-js com a publishable key, como no fluxo publico.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client } from "pg";
import { createClient } from "@supabase/supabase-js";

const DB_URL =
  process.env.SUPABASE_DB_URL ??
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const GIFT_SLUG = "cafeteira-expresso";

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
const keyAvailable = Boolean(KEY);

describe.skipIf(!dbAvailable || !keyAvailable)(
  "reserve_gift concorrencia (supabase-js / app)",
  () => {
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
        throw new Error(`Presente '${GIFT_SLUG}' nao encontrado. Rode db reset.`);
      }
      giftId = rows[0].id;

      await admin.query("delete from public.reservations where gift_id = $1", [
        giftId,
      ]);
      await admin.query(
        "update public.gifts set status = 'available' where id = $1",
        [giftId],
      );
    });

    afterAll(async () => {
      if (admin) await admin.end();
    });

    it("uma sucede, uma e rejeitada, resta uma reserva ativa, presente reserved", async () => {
      const c1 = createClient(URL, KEY!);
      const c2 = createClient(URL, KEY!);

      const [r1, r2] = await Promise.all([
        c1.rpc("reserve_gift", { p_gift_id: giftId, p_guest_name: "Alice" }),
        c2.rpc("reserve_gift", { p_gift_id: giftId, p_guest_name: "Bob" }),
      ]);

      const outcomes = [r1, r2];
      const success = outcomes.filter((r) => !r.error && r.data);
      const failed = outcomes.filter((r) => r.error);

      expect(success).toHaveLength(1);
      expect(failed).toHaveLength(1);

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
    });
  },
);
