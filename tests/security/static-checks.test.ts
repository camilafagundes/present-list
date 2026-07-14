import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { isSafeExternalUrl } from "@/lib/catalog/url";

const ROOT = process.cwd();

/** Percorre arquivos com extensao informada (exceto node_modules e .next). */
function collectFiles(dir: string, exts: Set<string>, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === ".next" || entry === "playwright-report") {
      continue;
    }
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      collectFiles(full, exts, out);
    } else if ([...exts].some((e) => entry.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

describe("checklist estatico de seguranca (MVP)", () => {
  it(".env.example nao contem valores de segredo preenchidos", () => {
    const raw = readFileSync(join(ROOT, ".env.example"), "utf8");
    expect(raw).not.toMatch(/NEXT_PUBLIC_SUPABASE_URL=https?:\/\//);
    expect(raw).not.toMatch(/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_/);
    expect(raw).not.toMatch(/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJ/);
  });

  it("codigo da aplicacao nao referencia service_role ou secret key", () => {
    const dirs = ["app", "components", "lib", "middleware.ts"].map((p) =>
      join(ROOT, p),
    );
    const files = dirs.flatMap((d) => {
      try {
        const st = statSync(d);
        return st.isDirectory()
          ? collectFiles(d, new Set([".ts", ".tsx", ".js", ".mjs"]))
          : [d];
      } catch {
        return [];
      }
    });

    const forbidden = [/service_role/i, /SUPABASE_SECRET/i, /secret_key/i];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      for (const pattern of forbidden) {
        expect(content, relative(ROOT, file)).not.toMatch(pattern);
      }
    }
  });

  it("migrations habilitam RLS em todas as tabelas publicas do dominio", () => {
    const tablesSql = readFileSync(
      join(ROOT, "supabase/migrations/20260713130200_tables.sql"),
      "utf8",
    );
    for (const table of [
      "profiles",
      "categories",
      "gifts",
      "reservations",
      "site_settings",
    ]) {
      expect(tablesSql).toContain(`alter table public.${table}`);
      expect(tablesSql).toContain("enable row level security");
    }
  });

  it("funcoes SECURITY DEFINER definem search_path explicito", () => {
    const migrationDir = join(ROOT, "supabase/migrations");
    const sqlFiles = readdirSync(migrationDir).filter((f) => f.endsWith(".sql"));
    for (const file of sqlFiles) {
      const content = readFileSync(join(migrationDir, file), "utf8");
      const fnBlocks =
        content.match(/create or replace function[\s\S]+?\$\$;/gi) ?? [];
      for (const block of fnBlocks) {
        if (!/security definer/i.test(block)) continue;
        expect(block, file).toMatch(/set search_path\s*=\s*public/i);
      }
    }
  });

  it("validador de URL externa aceita apenas https", () => {
    expect(isSafeExternalUrl("https://loja.com/p")).toBe(true);
    expect(isSafeExternalUrl("http://loja.com/p")).toBe(false);
  });
});
