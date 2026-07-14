export type AdminErrorCode =
  | "forbidden"
  | "not_found"
  | "invalid_transition"
  | "conflict"
  | "in_use"
  | "invalid"
  | "unknown";

export type AdminActionResult =
  | { ok: true }
  | { ok: false; code: AdminErrorCode; message: string };

const MESSAGES: Record<AdminErrorCode, string> = {
  forbidden: "Acesso restrito a administradores.",
  not_found: "Registro não encontrado.",
  invalid_transition: "Esta ação não é permitida para o estado atual.",
  conflict: "Já existe um item com esse slug.",
  in_use: "Este registro está vinculado e não pode ser removido.",
  invalid: "Dados inválidos. Verifique e tente novamente.",
  unknown: "Não foi possível concluir a operação. Tente novamente.",
};

export function adminFailure(code: AdminErrorCode): AdminActionResult {
  return { ok: false, code, message: MESSAGES[code] };
}

/** Traduz o SQLSTATE das funcoes admin em codigo/mensagem de negocio. */
export function mapAdminError(sqlState?: string | null): AdminActionResult {
  switch (sqlState) {
    case "P0001":
      return adminFailure("forbidden");
    case "P0002":
      return adminFailure("not_found");
    case "P0009":
      return adminFailure("invalid_transition");
    default:
      return adminFailure("unknown");
  }
}
