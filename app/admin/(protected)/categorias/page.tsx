import { Suspense } from "react";
import { getAdminCategories } from "@/lib/admin/catalog";
import { CategoryManager } from "@/components/admin/category-manager";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Categorias" };

export default function AdminCategoriesPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Categorias</h1>
        <p className="text-sm text-muted-foreground">
          Organize as categorias do catálogo.
        </p>
      </div>

      <Suspense fallback={<Skeleton />}>
        <CategoriesLoader />
      </Suspense>
    </div>
  );
}

async function CategoriesLoader() {
  let categories;
  try {
    categories = await getAdminCategories();
  } catch {
    return (
      <Card>
        <CardContent className="p-6">
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar as categorias. Tente novamente em
            instantes.
          </p>
        </CardContent>
      </Card>
    );
  }

  return <CategoryManager categories={categories} />;
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-lg border bg-muted/40" />
      ))}
    </div>
  );
}
