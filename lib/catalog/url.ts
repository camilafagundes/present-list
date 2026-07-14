/**
 * Valida uma URL externa. Por seguranca aceitamos SOMENTE `https:`.
 * Usada no servidor antes de expor/usar a URL da loja.
 */
export function isSafeExternalUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string") return false;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return false;
  }
  return parsed.protocol === "https:";
}
