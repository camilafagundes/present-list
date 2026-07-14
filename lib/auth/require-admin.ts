import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AdminContext = {
  userId: string;
  email: string | null;
  fullName: string | null;
};

type AdminProfileRow = {
  role: string;
  is_active: boolean;
  full_name: string | null;
};

/**
 * Autorizacao real da area administrativa (nao confie apenas no middleware).
 *
 * Recupera o usuario autenticado (getUser valida o token no servidor), le o
 * profile correspondente e exige role='admin' e is_active=true. Caso contrario,
 * redireciona para /admin/login. Deve proteger todo o segmento /admin.
 */
export async function requireAdmin(): Promise<AdminContext> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, is_active, full_name")
    .eq("id", user.id)
    .maybeSingle<AdminProfileRow>();

  if (error || !profile || profile.role !== "admin" || !profile.is_active) {
    redirect("/admin/login");
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    fullName: profile.full_name,
  };
}
