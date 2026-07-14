import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Convencao usada intencionalmente: middleware.ts (roda no Edge). No Next.js 16
// esta convencao esta deprecada em favor de proxy.ts, porem o projeto usa
// middleware.ts por decisao explicita (ver ADR-004). Nao pode coexistir com
// proxy.ts (o Next lanca erro se ambos existirem).
export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Aplica a todas as rotas, exceto:
     * - _next/static (arquivos estaticos)
     * - _next/image (otimizacao de imagens)
     * - favicon.ico
     * - arquivos de imagem (.svg, .png, .jpg, .jpeg, .gif, .webp)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
