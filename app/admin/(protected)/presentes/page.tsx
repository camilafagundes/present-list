import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { getAdminGifts, type AdminGiftListItem } from "@/lib/admin/catalog";
import { formatCurrency } from "@/lib/catalog/format";
import { AdminSearch } from "@/components/admin/admin-search";
import { Pagination } from "@/components/admin/pagination";
import { GiftRowActions } from "@/components/admin/gift-row-actions";
import { AdminGiftThumbnail } from "@/components/admin/admin-gift-thumbnail";
import { GiftStatusBadge } from "@/components/public/gift-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Presentes" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export default function AdminGiftsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Presentes</h1>
          <p className="text-sm text-muted-foreground">
            Cadastre, edite e organize os presentes da lista.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/presentes/novo">
            <Plus aria-hidden="true" />
            Novo presente
          </Link>
        </Button>
      </div>

      <AdminSearch placeholder="Pesquisar por título ou slug" />

      <Suspense fallback={<ListSkeleton />}>
        <GiftsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function GiftsList({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const q = first(sp.q) ?? "";
  const page = Number(first(sp.page) ?? "1") || 1;

  let result;
  try {
    result = await getAdminGifts({ q, page });
  } catch {
    return (
      <Card>
        <CardContent className="p-6">
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar os presentes. Tente novamente em instantes.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (result.items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
          <p className="font-medium">Nenhum presente encontrado</p>
          <p className="text-sm text-muted-foreground">
            {q
              ? "Ajuste a pesquisa para ver outros presentes."
              : "Cadastre o primeiro presente para começar."}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Tabela — desktop */}
      <div className="hidden overflow-x-auto rounded-lg border lg:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <Th>Imagem</Th>
              <Th>Título</Th>
              <Th>Categoria</Th>
              <Th>Status</Th>
              <Th>Ativo</Th>
              <Th>Preço</Th>
              <Th>Ordem</Th>
              <Th>Ações</Th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((g) => (
              <tr key={g.id} className="border-t">
                <Td>
                  <AdminGiftThumbnail imagePath={g.imagePath} title={g.title} />
                </Td>
                <Td>
                  <span className="font-medium">{g.title}</span>
                  <span className="block text-xs text-muted-foreground">
                    /{g.slug}
                  </span>
                </Td>
                <Td>{g.categoryName ?? "—"}</Td>
                <Td>
                  <GiftStatusBadge status={g.status} />
                </Td>
                <Td>{g.isActive ? "Sim" : "Não"}</Td>
                <Td>{formatCurrency(g.estimatedPrice) ?? "—"}</Td>
                <Td>{g.displayOrder}</Td>
                <Td>
                  <GiftRowActions
                    gift={{
                      id: g.id,
                      title: g.title,
                      slug: g.slug,
                      isActive: g.isActive,
                      status: g.status,
                    }}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cards — mobile/tablet */}
      <div className="flex flex-col gap-3 lg:hidden">
        {result.items.map((g) => (
          <GiftCardRow key={g.id} gift={g} />
        ))}
      </div>

      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        searchParams={{ q: q || undefined }}
      />
    </div>
  );
}

function GiftCardRow({ gift }: { gift: AdminGiftListItem }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <AdminGiftThumbnail imagePath={gift.imagePath} title={gift.title} />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{gift.title}</p>
                <p className="truncate text-xs text-muted-foreground">/{gift.slug}</p>
              </div>
              <GiftStatusBadge status={gift.status} />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span>Categoria: {gift.categoryName ?? "—"}</span>
          <span>Ativo: {gift.isActive ? "Sim" : "Não"}</span>
          <span>Preço: {formatCurrency(gift.estimatedPrice) ?? "—"}</span>
          <span>Ordem: {gift.displayOrder}</span>
        </div>
        <GiftRowActions
          gift={{
            id: gift.id,
            title: gift.title,
            slug: gift.slug,
            isActive: gift.isActive,
            status: gift.status,
          }}
        />
      </CardContent>
    </Card>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="whitespace-nowrap px-3 py-2 font-medium">{children}</th>;
}
function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-3 py-2 align-top">{children}</td>;
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-lg border bg-muted/40" />
      ))}
    </div>
  );
}
