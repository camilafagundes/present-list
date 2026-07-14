import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAdminCategories, getAdminGiftById } from "@/lib/admin/catalog";
import { GiftForm } from "@/components/admin/gift-form";

export const metadata = { title: "Editar presente" };

type Params = Promise<{ id: string }>;

export default async function EditGiftPage({ params }: { params: Params }) {
  const { id } = await params;

  const [gift, categories] = await Promise.all([
    getAdminGiftById(id),
    getAdminCategories(),
  ]);

  if (!gift) notFound();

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
        <h1 className="mt-2 text-2xl font-bold">Editar presente</h1>
        <p className="text-sm text-muted-foreground">{gift.title}</p>
      </div>

      <GiftForm mode="edit" gift={gift} categories={categories} />
    </div>
  );
}
