import { GiftCard } from "@/components/public/gift-card";
import type { Gift } from "@/lib/types/database";

export function GiftGrid({
  gifts,
  categoryNameById,
  showPrice,
  privacyNotice,
}: {
  gifts: Gift[];
  categoryNameById: Map<string, string>;
  showPrice: boolean;
  privacyNotice?: string | null;
}) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {gifts.map((gift) => (
        <li key={gift.id} className="flex">
          <div className="flex w-full">
            <GiftCard
              gift={gift}
              categoryName={
                gift.category_id
                  ? (categoryNameById.get(gift.category_id) ?? null)
                  : null
              }
              showPrice={showPrice}
              privacyNotice={privacyNotice}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
