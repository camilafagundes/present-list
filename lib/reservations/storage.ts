/**
 * Armazenamento minimo do token no navegador, para o visitante conseguir
 * retornar a pagina de confirmacao. Guardamos APENAS o token necessario.
 */
const PREFIX = "pl.reservation.";

export function saveReservationToken(slug: string, token: string): void {
  try {
    window.localStorage.setItem(`${PREFIX}${slug}`, token);
  } catch {
    // Armazenamento indisponivel (modo privado etc.): ignorar silenciosamente.
  }
}

export function getReservationToken(slug: string): string | null {
  try {
    return window.localStorage.getItem(`${PREFIX}${slug}`);
  } catch {
    return null;
  }
}

export function clearReservationToken(slug: string): void {
  try {
    window.localStorage.removeItem(`${PREFIX}${slug}`);
  } catch {
    // ignora
  }
}
