import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GiftImage } from "@/components/public/gift-image";
import { GiftStatusBadge } from "@/components/public/gift-status-badge";
import { ReserveDialog } from "@/components/public/reserve-dialog";
import { getGiftBySlug, getSiteSettings } from "@/lib/catalog/queries";
import { giftImageUrl } from "@/lib/catalog/images";
import { formatCurrency } from "@/lib/catalog/format";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const gift = await getGiftBySlug(slug);
    if (!gift) return { title: "Presente não encontrado" };
    return {
      title: gift.title,
      description: gift.description ?? undefined,
    };
  } catch {
    return { title: "Presente" };
  }
}

export default async function GiftDetailPage({ params }: { params: Params }) {
  const { slug } = await params;

  const [gift, settings] = await Promise.all([
    getGiftBySlug(slug),
    getSiteSettings().catch(() => null),
  ]);

  if (!gift) notFound();

  const showPrice = settings?.show_prices ?? false;
  const price = showPrice ? formatCurrency(gift.estimated_price) : null;
  const isAvailable = gift.status === "available";
  const isReserved = gift.status === "reserved";
  const isAcquired = gift.status === "acquired";

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Voltar à lista
      </Link>

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div>
          <GiftImage src={giftImageUrl(gift.image_path)} alt={gift.title} />
        </div>

        <div className="flex flex-col gap-4">
          <GiftStatusBadge status={gift.status} />
          <h1 className="text-2xl font-bold sm:text-3xl">{gift.title}</h1>

          {price && <p className="text-xl font-medium">{price}</p>}

          {gift.description && (
            <p className="whitespace-pre-line text-muted-foreground">
              {gift.description}
            </p>
          )}

          <div className="mt-2">
            {isAvailable && (
              <ReserveDialog
                giftId={gift.id}
                giftSlug={gift.slug}
                giftTitle={gift.title}
                privacyNotice={settings?.privacy_notice ?? null}
                triggerSize="lg"
                triggerClassName="w-full sm:w-auto"
              />
            )}
            {isReserved && (
              <div className="flex flex-col gap-2">
                <Button
                  size="lg"
                  className="w-full sm:w-auto"
                  disabled
                  aria-disabled="true"
                >
                  RESERVADO
                </Button>
                <p className="text-sm text-muted-foreground">
                  Este presente está reservado no momento.
                </p>
              </div>
            )}
            {isAcquired && (
              <div className="flex flex-col gap-2">
                <span className="status-acquired-strong inline-flex w-fit rounded-md px-3 py-1 text-sm font-bold tracking-wide">
                  ADQUIRIDO
                </span>
                <p className="text-sm text-muted-foreground">
                  Este presente já foi adquirido.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
