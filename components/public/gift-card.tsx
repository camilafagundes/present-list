import Link from "next/link";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GiftImage } from "@/components/public/gift-image";
import { GiftStatusBadge } from "@/components/public/gift-status-badge";
import { ReserveDialog } from "@/components/public/reserve-dialog";
import { giftImageUrl } from "@/lib/catalog/images";
import { formatCurrency } from "@/lib/catalog/format";
import type { Gift } from "@/lib/types/database";

export function GiftCard({
  gift,
  categoryName,
  showPrice,
  privacyNotice,
}: {
  gift: Gift;
  categoryName?: string | null;
  showPrice: boolean;
  privacyNotice?: string | null;
}) {
  const price = showPrice ? formatCurrency(gift.estimated_price) : null;
  const detailHref = `/presente/${gift.slug}`;
  const isAvailable = gift.status === "available";
  const isReserved = gift.status === "reserved";
  const isAcquired = gift.status === "acquired";

  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="p-4 pb-0">
        <div className="relative">
          <GiftImage src={giftImageUrl(gift.image_path)} alt={gift.title} />
          {isAcquired && (
            <span className="status-acquired-strong absolute right-2 top-2 rounded-md px-2 py-1 text-xs font-bold tracking-wide">
              ADQUIRIDO
            </span>
          )}
        </div>
      </div>

      <CardContent className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          {categoryName ? (
            <span className="truncate text-xs text-muted-foreground">
              {categoryName}
            </span>
          ) : (
            <span />
          )}
          <GiftStatusBadge status={gift.status} />
        </div>

        <h3 className="font-semibold leading-tight">
          <Link
            href={detailHref}
            className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {gift.title}
          </Link>
        </h3>

        {gift.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {gift.description}
          </p>
        )}

        {price && <p className="mt-auto pt-2 font-medium">{price}</p>}
      </CardContent>

      <CardFooter className="p-4 pt-0">
        {isAvailable && (
          <ReserveDialog
            giftId={gift.id}
            giftSlug={gift.slug}
            giftTitle={gift.title}
            privacyNotice={privacyNotice}
            triggerClassName="w-full"
          />
        )}
        {isReserved && (
          <Button className="w-full" disabled aria-disabled="true">
            RESERVADO
          </Button>
        )}
        {isAcquired && (
          <Button
            className="w-full"
            variant="secondary"
            disabled
            aria-disabled="true"
          >
            ADQUIRIDO
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
