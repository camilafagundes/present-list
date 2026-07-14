import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { ConfirmPanel } from "@/components/public/confirm-panel";
import { getReservationStatus } from "@/lib/reservations/queries";
import { isValidReservationToken } from "@/lib/validations/reservation";

type Params = Promise<{ token: string }>;

// Referrer-Policy: no-referrer para esta rota. Garante que o token presente na
// URL NUNCA vaze pelo cabecalho Referer para destinos externos.
export const metadata: Metadata = {
  title: "Confirmar presente",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function BackToList() {
  return (
    <Link
      href="/"
      className="inline-block text-primary underline-offset-4 hover:underline"
    >
      Voltar à lista de presentes
    </Link>
  );
}

export default async function ConfirmPage({ params }: { params: Params }) {
  const { token } = await params;

  if (!isValidReservationToken(token)) {
    return (
      <PageShell>
        <p className="text-muted-foreground">
          Este link de confirmação é inválido ou está incompleto. Verifique o
          endereço e tente novamente.
        </p>
        <BackToList />
      </PageShell>
    );
  }

  let reservation;
  try {
    reservation = await getReservationStatus(token);
  } catch {
    return (
      <PageShell>
        <p role="alert" className="text-destructive">
          Não foi possível consultar sua reserva agora. Tente novamente em
          instantes.
        </p>
        <BackToList />
      </PageShell>
    );
  }

  if (!reservation) {
    return (
      <PageShell>
        <p className="text-muted-foreground">
          Não encontramos nenhuma reserva para este link. Ele pode ter expirado
          ou sido removido.
        </p>
        <BackToList />
      </PageShell>
    );
  }

  const giftName = (
    <span className="font-medium text-foreground">{reservation.giftTitle}</span>
  );

  if (reservation.status === "confirmed") {
    return (
      <PageShell>
        <div className="flex items-center gap-3">
          <CheckCircle2
            className="size-6 text-[hsl(var(--status-acquired))]"
            aria-hidden="true"
          />
          <p className="text-lg font-semibold">
            COMPRA CONFIRMADA — este presente já está marcado como ADQUIRIDO.
          </p>
        </div>
        <p className="text-muted-foreground">
          Obrigado por confirmar a compra de {giftName}.
        </p>
        <BackToList />
      </PageShell>
    );
  }

  if (reservation.status === "expired") {
    return (
      <PageShell>
        <div className="flex items-center gap-3">
          <Clock className="size-6 text-muted-foreground" aria-hidden="true" />
          <p className="text-lg font-semibold">Reserva expirada</p>
        </div>
        <p className="text-muted-foreground">
          O prazo desta reserva terminou e o presente foi liberado para outras
          pessoas. Se ainda quiser presenteá-lo, escolha novamente na lista.
        </p>
        <BackToList />
      </PageShell>
    );
  }

  if (reservation.status === "cancelled") {
    return (
      <PageShell>
        <div className="flex items-center gap-3">
          <XCircle className="size-6 text-muted-foreground" aria-hidden="true" />
          <p className="text-lg font-semibold">Reserva cancelada</p>
        </div>
        <p className="text-muted-foreground">
          Esta reserva foi cancelada e o presente voltou a ficar disponível na
          lista.
        </p>
        <BackToList />
      </PageShell>
    );
  }

  // status === "active"
  return (
    <PageShell>
      <p className="text-muted-foreground">
        Você reservou {giftName}. Depois de comprar na loja, confirme aqui que o
        presente foi adquirido — ou cancele para liberá-lo a outras pessoas.
      </p>
      <ConfirmPanel
        token={token}
        giftTitle={reservation.giftTitle}
        expiresAt={reservation.expiresAt}
      />
    </PageShell>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-10 sm:py-16">
      <h1 className="text-2xl font-bold sm:text-3xl">Confirmar presente</h1>
      <div className="mt-6 space-y-4">{children}</div>
    </main>
  );
}
