import { getSiteSettings } from "@/lib/catalog/queries";

/**
 * Cabecalho do catalogo: nome da lista, texto introdutorio e instrucoes.
 * Resiliente: se a leitura de configuracoes falhar, usa textos neutros.
 */
export async function CatalogHeader() {
  let title = "Lista de Presentes";
  let introduction: string | null = null;
  let privacyNotice: string | null = null;

  try {
    const settings = await getSiteSettings();
    title = settings?.site_title?.trim() || title;
    introduction = settings?.introduction?.trim() || null;
    privacyNotice = settings?.privacy_notice?.trim() || null;
  } catch {
    // Mantem os textos neutros de fallback.
  }

  return (
    <header className="flex flex-col gap-3">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      {introduction && (
        <p className="max-w-2xl text-muted-foreground">{introduction}</p>
      )}
      <p className="max-w-2xl text-sm text-muted-foreground">
        Escolha um presente disponível e clique em{" "}
        <span className="font-medium text-foreground">Escolher presente</span>.
        Você será encaminhado à loja para concluir a compra.
      </p>
      {privacyNotice && (
        <p className="max-w-2xl text-xs text-muted-foreground">{privacyNotice}</p>
      )}
    </header>
  );
}
