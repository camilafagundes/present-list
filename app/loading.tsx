import {
  FiltersSkeleton,
  GiftGridSkeleton,
  HeaderSkeleton,
} from "@/components/public/catalog-skeletons";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
      <HeaderSkeleton />
      <section className="mt-8">
        <FiltersSkeleton />
        <div className="mt-6">
          <GiftGridSkeleton />
        </div>
      </section>
    </main>
  );
}
