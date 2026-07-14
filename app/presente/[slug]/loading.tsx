export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12">
      <div className="h-4 w-28 animate-pulse rounded bg-muted" />
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-muted" />
        <div className="flex flex-col gap-4">
          <div className="h-6 w-24 animate-pulse rounded bg-muted" />
          <div className="h-8 w-3/4 animate-pulse rounded bg-muted" />
          <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
          <div className="h-24 w-full animate-pulse rounded bg-muted" />
          <div className="h-11 w-40 animate-pulse rounded-md bg-muted" />
        </div>
      </div>
    </main>
  );
}
