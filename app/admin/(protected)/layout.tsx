import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/require-admin";
import { AdminNav } from "@/components/admin/admin-nav";

/**
 * Layout do segmento administrativo protegido.
 *
 * A guarda (requireAdmin) roda dentro de um Suspense porque le a sessao (acesso
 * dinamico) sob cacheComponents. Se a autorizacao falhar, requireAdmin
 * redireciona e o conteudo protegido nunca e renderizado.
 */
export default function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <AdminNav email={admin.email} />
      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-5xl p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

function AdminLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
      Carregando...
    </div>
  );
}
