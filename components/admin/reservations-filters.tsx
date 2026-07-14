"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring";

const STATUS_OPTIONS = [
  { value: "all", label: "Todas" },
  { value: "active", label: "Ativas" },
  { value: "confirmed", label: "Confirmadas" },
  { value: "cancelled", label: "Canceladas" },
  { value: "expired", label: "Expiradas" },
] as const;

const SORT_OPTIONS = [
  { value: "recent", label: "Mais recentes" },
  { value: "oldest", label: "Mais antigas" },
] as const;

export function ReservationsFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(searchParams.get("q") ?? "");

  const updateParam = useCallback(
    (key: string, value: string, resetDefault: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== resetDefault) params.set(key, value);
      else params.delete(key);
      startTransition(() =>
        router.replace(`${pathname}?${params.toString()}`, { scroll: false }),
      );
    },
    [router, pathname, searchParams],
  );

  useEffect(() => {
    const handle = setTimeout(() => {
      const current = searchParams.get("q") ?? "";
      if (q !== current) updateParam("q", q, "");
    }, 350);
    return () => clearTimeout(handle);
  }, [q, searchParams, updateParam]);

  return (
    <div
      role="search"
      aria-busy={isPending}
      className="grid gap-3 sm:grid-cols-3"
    >
      <div className="flex flex-col gap-1">
        <Label htmlFor="res-search">Buscar</Label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="res-search"
            type="search"
            placeholder="Presente ou nome do visitante"
            className="pl-8"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor="res-status">Status</Label>
        <select
          id="res-status"
          className={selectClass}
          value={searchParams.get("status") ?? "all"}
          onChange={(e) => updateParam("status", e.target.value, "all")}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor="res-sort">Ordenar por data</Label>
        <select
          id="res-sort"
          className={selectClass}
          value={searchParams.get("sort") ?? "recent"}
          onChange={(e) => updateParam("sort", e.target.value, "recent")}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
