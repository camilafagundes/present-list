import { Suspense } from "react";
import Link from "next/link";
import { getDashboardStats } from "@/lib/admin/queries";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Dashboard" };

export default function AdminDashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Visão geral da lista de presentes e das reservas.
        </p>
      </div>

      <Suspense fallback={<StatsSkeleton />}>
        <DashboardStats />
      </Suspense>
    </div>
  );
}

async function DashboardStats() {
  let stats;
  try {
    stats = await getDashboardStats();
  } catch {
    return (
      <Card>
        <CardContent className="p-6">
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar os indicadores agora. Recarregue a página
            em instantes.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="stats-gifts" className="flex flex-col gap-3">
        <h2 id="stats-gifts" className="text-sm font-semibold text-muted-foreground">
          Presentes
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Total" value={stats.giftsTotal} />
          <Stat label="Disponíveis" value={stats.giftsAvailable} />
          <Stat label="Reservados" value={stats.giftsReserved} />
          <Stat label="Adquiridos" value={stats.giftsAcquired} />
          <Stat label="Inativos" value={stats.giftsInactive} />
          <Stat label="% Aquisição" value={`${stats.acquisitionRate}%`} />
        </div>
      </section>

      <section aria-labelledby="stats-res" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2
            id="stats-res"
            className="text-sm font-semibold text-muted-foreground"
          >
            Reservas
          </h2>
          <Link
            href="/admin/reservas"
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Ver reservas
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Ativas" value={stats.reservationsActive} />
          <Stat
            label="Prestes a expirar (15 min)"
            value={stats.reservationsExpiringSoon}
          />
          <Stat label="Expiradas" value={stats.reservationsExpired} />
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-2xl font-bold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-20 animate-pulse rounded-lg border bg-muted/40"
        />
      ))}
    </div>
  );
}
