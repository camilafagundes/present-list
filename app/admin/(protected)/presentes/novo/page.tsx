import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getAdminCategories } from "@/lib/admin/catalog";
import { GiftForm } from "@/components/admin/gift-form";

export const metadata = { title: "Novo presente" };

export default async function NewGiftPage() {
  const categories = await getAdminCategories();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/admin/presentes"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar aos presentes
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Novo presente</h1>
      </div>

      <GiftForm mode="create" categories={categories} />
    </div>
  );
}
