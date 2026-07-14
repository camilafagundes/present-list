import { Suspense } from "react";
import Link from "next/link";
import { getReservations } from "@/lib/admin/queries";
import { formatDateTime } from "@/lib/admin/format";
import type {
  AdminReservation,
  ReservationSort,
  ReservationStatusFilter,
} from "@/lib/admin/types";
import { ReservationsFilters } from "@/components/admin/reservations-filters";
import { ReservationStatusBadge } from "@/components/admin/reservation-status-badge";
import { ReservationActions } from "@/components/admin/reservation-actions";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Reservas" };

type SearchParams = Record<string, string | string[] | undefined>;

const VALID_STATUS: ReservationStatusFilter[] = [
  "all",
  "active",
  "confirmed",
  "cancelled",
  "expired",
];

function parse(searchParams: SearchParams) {
  const first = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  const statusRaw = first(searchParams.status) ?? "all";
  const status: ReservationStatusFilter = VALID_STATUS.includes(
    statusRaw as ReservationStatusFilter,
  )
    ? (statusRaw as ReservationStatusFilter)
    : "all";
  const sort: ReservationSort =
    first(searchParams.sort) === "oldest" ? "oldest" : "recent";
  return { status, sort, q: first(searchParams.q) ?? "" };
}

export default function AdminReservationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Reservas</h1>
        <p className="text-sm text-muted-foreground">
          Gerencie reservas: confirme aquisições, cancele ou libere presentes.
        </p>
      </div>

      <ReservationsFilters />

      <Suspense fallback={<ListSkeleton />}>
        <ReservationsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ReservationsList({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const query = parse(await searchParams);

  let reservations: AdminReservation[];
  try {
    reservations = await getReservations(query);
  } catch {
    return (
      <Card>
        <CardContent className="p-6">
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar as reservas. Tente novamente em instantes.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (reservations.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
          <p className="font-medium">Nenhuma reserva encontrada</p>
          <p className="text-sm text-muted-foreground">
            Ajuste os filtros ou aguarde novas reservas dos visitantes.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* Tabela — desktop */}
      <div className="hidden overflow-x-auto rounded-lg border lg:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <Th>Presente</Th>
              <Th>Visitante</Th>
              <Th>Status</Th>
              <Th>Reservada</Th>
              <Th>Expira</Th>
              <Th>Redirecionado</Th>
              <Th>Confirmada</Th>
              <Th>Cancelada</Th>
              <Th>Ações</Th>
            </tr>
          </thead>
          <tbody>
            {reservations.map((r) => (
              <tr key={r.id} className="border-t align-top">
                <Td>
                  <GiftLink title={r.giftTitle} slug={r.giftSlug} />
                </Td>
                <Td>{r.guestName ?? "—"}</Td>
                <Td>
                  <ReservationStatusBadge status={r.effectiveStatus} />
                </Td>
                <Td>{formatDateTime(r.reservedAt)}</Td>
                <Td>{formatDateTime(r.expiresAt)}</Td>
                <Td>{formatDateTime(r.redirectedAt)}</Td>
                <Td>{formatDateTime(r.confirmedAt)}</Td>
                <Td>{formatDateTime(r.cancelledAt)}</Td>
                <Td>
                  <ReservationActions reservation={r} />
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cards — mobile/tablet */}
      <div className="flex flex-col gap-3 lg:hidden">
        {reservations.map((r) => (
          <Card key={r.id}>
            <CardContent className="flex flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <GiftLink title={r.giftTitle} slug={r.giftSlug} />
                <ReservationStatusBadge status={r.effectiveStatus} />
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <Field label="Visitante" value={r.guestName ?? "—"} />
                <Field label="Reservada" value={formatDateTime(r.reservedAt)} />
                <Field label="Expira" value={formatDateTime(r.expiresAt)} />
                <Field
                  label="Redirecionado"
                  value={formatDateTime(r.redirectedAt)}
                />
                <Field label="Confirmada" value={formatDateTime(r.confirmedAt)} />
                <Field label="Cancelada" value={formatDateTime(r.cancelledAt)} />
              </dl>
              <ReservationActions reservation={r} />
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}

function GiftLink({ title, slug }: { title: string; slug: string }) {
  if (!slug) return <span className="font-medium">{title}</span>;
  return (
    <Link
      href={`/presente/${slug}`}
      className="font-medium text-primary underline-offset-4 hover:underline"
    >
      {title}
    </Link>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="whitespace-nowrap px-3 py-2 font-medium">{children}</th>;
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="whitespace-nowrap px-3 py-2">{children}</td>;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-lg border bg-muted/40" />
      ))}
    </div>
  );
}
