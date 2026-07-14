import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminLoginForm } from "@/components/admin/admin-login-form";

type AdminFlagRow = { role: string; is_active: boolean };

/**
 * Componente dinamico (le sessao) isolado em Suspense: se ja houver um admin
 * autenticado, redireciona para /admin. Caso contrario nao renderiza nada.
 */
async function RedirectIfAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .maybeSingle<AdminFlagRow>();

    if (profile?.role === "admin" && profile.is_active) {
      redirect("/admin");
    }
  }

  return null;
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Suspense fallback={null}>
        <RedirectIfAdmin />
      </Suspense>
      <AdminLoginForm />
    </main>
  );
}
