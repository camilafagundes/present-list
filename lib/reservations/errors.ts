/**
 * Mapeamento dos codigos das funcoes PostgreSQL para mensagens amigaveis.
 * Nunca inclui token nem detalhes internos.
 */

export type ReserveErrorCode =
  | "not_found"
  | "inactive"
  | "acquired"
  | "conflict"
  | "expired"
  | "invalid"
  | "unknown";

export type ReserveSuccess = {
  ok: true;
  token: string;
  expiresAt: string;
  purchaseUrl: string;
};

export type ActionFailure = {
  ok: false;
  code: ReserveErrorCode;
  message: string;
};

export type ReserveResult = ReserveSuccess | ActionFailure;

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | ActionFailure;

const MESSAGES: Record<ReserveErrorCode, string> = {
  not_found: "Presente nao encontrado.",
  inactive: "Este presente nao esta disponivel.",
  acquired: "Este presente ja foi adquirido.",
  conflict: "Este presente acabou de ser reservado por outra pessoa.",
  expired: "A reserva expirou. Tente escolher novamente.",
  invalid: "Dados invalidos. Verifique e tente novamente.",
  unknown: "Nao foi possivel concluir a operacao. Tente novamente.",
};

/** Traduz um SQLSTATE das funcoes (P00xx) em codigo/mensagem de negocio. */
export function mapReserveError(sqlState?: string | null): ActionFailure {
  const code = ((): ReserveErrorCode => {
    switch (sqlState) {
      case "P0002":
        return "not_found";
      case "P0003":
        return "inactive";
      case "P0004":
        return "acquired";
      case "P0005":
        return "conflict";
      case "P0006":
        // reserva nao ativa (token ja usado/cancelado/expirado)
        return "expired";
      case "P0007":
        return "expired";
      case "P0008":
        return "acquired";
      default:
        return "unknown";
    }
  })();

  return { ok: false, code, message: MESSAGES[code] };
}

export function failure(code: ReserveErrorCode): ActionFailure {
  return { ok: false, code, message: MESSAGES[code] };
}
