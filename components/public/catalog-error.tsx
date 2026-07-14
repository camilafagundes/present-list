import { AlertTriangle } from "lucide-react";

export function CatalogError() {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-12 text-center"
    >
      <AlertTriangle
        className="size-10 text-muted-foreground"
        aria-hidden="true"
      />
      <p className="font-medium">Não foi possível carregar os presentes</p>
      <p className="max-w-md text-sm text-muted-foreground">
        Ocorreu um erro ao consultar a lista. Atualize a página em instantes.
      </p>
    </div>
  );
}
