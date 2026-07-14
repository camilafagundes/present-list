import { Suspense } from "react";
import { CatalogHeader } from "@/components/public/catalog-header";
import { CatalogError } from "@/components/public/catalog-error";
import { EmptyState } from "@/components/public/empty-state";
import { FiltersBar } from "@/components/public/filters-bar";
import { GiftGrid } from "@/components/public/gift-grid";
import {
  FiltersSkeleton,
  GiftGridSkeleton,
  HeaderSkeleton,
} from "@/components/public/catalog-skeletons";
import { parseCatalogFilters } from "@/lib/catalog/filters";
import {
  getActiveCategories,
  getGifts,
  getSiteSettings,
} from "@/lib/catalog/queries";

type SearchParams = Record<string, string | string[] | undefined>;

export default function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
      <Suspense fallback={<HeaderSkeleton />}>
        <CatalogHeader />
      </Suspense>

      <section className="mt-8">
        <Suspense fallback={<FiltersSkeleton />}>
          <FiltersSection />
        </Suspense>

        <div className="mt-6">
          <Suspense fallback={<GiftGridSkeleton />}>
            <GiftResults searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}

async function FiltersSection() {
  let categories: Awaited<ReturnType<typeof getActiveCategories>> = [];
  try {
    categories = await getActiveCategories();
  } catch {
    // Busca/status/ordenacao seguem funcionando mesmo sem categorias.
  }
  return <FiltersBar categories={categories} />;
}

async function GiftResults({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const filters = parseCatalogFilters(await searchParams);

  try {
    const [settings, categories] = await Promise.all([
      getSiteSettings(),
      getActiveCategories(),
    ]);
    const showAcquired = settings?.show_acquired_gifts ?? true;
    const showPrice = settings?.show_prices ?? false;
    const gifts = await getGifts(filters, showAcquired);

    if (gifts.length === 0) {
      const hasFilters =
        Boolean(filters.q) || Boolean(filters.category) || filters.status !== "all";
      return (
        <EmptyState
          title={
            hasFilters
              ? "Nenhum presente encontrado"
              : "A lista ainda não tem presentes"
          }
          description={
            hasFilters
              ? "Ajuste a busca ou os filtros para ver outros presentes."
              : "Assim que houver presentes cadastrados, eles aparecerão aqui."
          }
        />
      );
    }

    const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));
    return (
      <GiftGrid
        gifts={gifts}
        categoryNameById={categoryNameById}
        showPrice={showPrice}
        privacyNotice={settings?.privacy_notice ?? null}
      />
    );
  } catch {
    return <CatalogError />;
  }
}
