import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Cliente Supabase para SERVER COMPONENTS (leitura em RSC).
 *
 * Em Server Components os cookies sao somente leitura; por isso o `setAll`
 * abaixo ignora erros de escrita (a renovacao de sessao acontece no middleware).
 * Para escrever cookies (login/logout), use os clientes de Server Action
 * (`server-action.ts`) ou Route Handler (`route-handler.ts`).
 *
 * Importante (Fluid compute): nunca guarde este client em variavel global.
 * Crie um novo a cada uso.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have proxy refreshing
            // user sessions.
          }
        },
      },
    },
  );
}
