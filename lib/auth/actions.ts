"use server";

import { redirect } from "next/navigation";
import { createServerActionClient } from "@/lib/supabase/server-action";

/**
 * Encerra a sessao do administrador e redireciona para o login.
 * Usa o cliente de Server Action (cookie store gravavel).
 */
export async function signOutAction() {
  const supabase = await createServerActionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
