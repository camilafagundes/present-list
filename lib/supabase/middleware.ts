import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasEnvVars } from "../utils";

/**
 * Renovacao segura da sessao + verificacao PRELIMINAR de acesso.
 *
 * ATENCAO: o middleware NAO e a autorizacao real. Ele apenas renova os cookies
 * de sessao e, como primeira barreira, exige uma sessao para a area /admin.
 * A autorizacao efetiva (role='admin' + is_active) ocorre em requireAdmin()
 * (layout/Server Actions/consultas) e nas politicas RLS do banco.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  // Sem variaveis de ambiente configuradas, nao ha o que renovar.
  if (!hasEnvVars) {
    return supabaseResponse;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Nao execute codigo entre createServerClient e getClaims(): isso pode causar
  // logout aleatorio dos usuarios.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const { pathname } = request.nextUrl;
  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminLogin = pathname === "/admin/login";

  // Verificacao preliminar: exige sessao para a area administrativa
  // (exceto a propria pagina de login). A checagem de papel e feita adiante.
  if (isAdminArea && !isAdminLogin && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    return NextResponse.redirect(url);
  }

  // IMPORTANTE: retorne o supabaseResponse como esta (com os cookies) para nao
  // dessincronizar a sessao entre navegador e servidor.
  return supabaseResponse;
}
