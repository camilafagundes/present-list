import { Suspense } from "react";
import { getAdminSiteSettings } from "@/lib/admin/queries";
import { SettingsForm } from "@/components/admin/settings-form";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Configurações" };

export default function AdminSettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Configurações</h1>
        <p className="text-sm text-muted-foreground">
          Ajuste as informações e o comportamento público da lista.
        </p>
      </div>

      <Card>
        <CardContent className="p-6">
          <Suspense fallback={<FormSkeleton />}>
            <SettingsLoader />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

async function SettingsLoader() {
  let settings;
  try {
    settings = await getAdminSiteSettings();
  } catch {
    return (
      <p role="alert" className="text-sm text-destructive">
        Não foi possível carregar as configurações. Tente novamente em
        instantes.
      </p>
    );
  }

  if (!settings) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma configuração encontrada. Execute o seed do banco para criar o
        registro inicial.
      </p>
    );
  }

  return <SettingsForm settings={settings} />;
}

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-md bg-muted/40" />
      ))}
    </div>
  );
}
