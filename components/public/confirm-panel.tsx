"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  cancelReservationAction,
  confirmReservationAction,
} from "@/lib/reservations/actions";

type View =
  | { kind: "active" }
  | { kind: "confirmed" }
  | { kind: "cancelled" }
  | { kind: "expired" }
  | { kind: "postponed" }
  | { kind: "error"; message: string };

type Busy = "none" | "confirm" | "cancel";

function formatExpiry(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function ConfirmPanel({
  token,
  giftTitle,
  expiresAt,
}: {
  token: string;
  giftTitle: string;
  expiresAt: string;
}) {
  const [view, setView] = useState<View>({ kind: "active" });
  const [busy, setBusy] = useState<Busy>("none");
  const [cancelOpen, setCancelOpen] = useState(false);

  async function handleConfirm() {
    if (busy !== "none") return; // impede multiplos cliques
    setBusy("confirm");
    try {
      const result = await confirmReservationAction(token);
      if (result.ok) {
        setView({ kind: "confirmed" });
      } else if (result.code === "expired") {
        setView({ kind: "expired" });
      } else {
        setView({ kind: "error", message: result.message });
      }
    } catch {
      setView({ kind: "error", message: "Falha de conexão. Tente novamente." });
    } finally {
      setBusy("none");
    }
  }

  async function handleCancel() {
    if (busy !== "none") return;
    setBusy("cancel");
    try {
      const result = await cancelReservationAction(token);
      if (result.ok) {
        setCancelOpen(false);
        setView({ kind: "cancelled" });
      } else if (result.code === "acquired") {
        setCancelOpen(false);
        setView({
          kind: "error",
          message:
            "Este presente já foi confirmado como adquirido e não pode ser cancelado.",
        });
      } else if (result.code === "expired") {
        setCancelOpen(false);
        setView({ kind: "expired" });
      } else {
        setCancelOpen(false);
        setView({ kind: "error", message: result.message });
      }
    } catch {
      setCancelOpen(false);
      setView({ kind: "error", message: "Falha de conexão. Tente novamente." });
    } finally {
      setBusy("none");
    }
  }

  if (view.kind === "confirmed") {
    return (
      <ResultCard
        icon={
          <CheckCircle2
            className="size-6 text-[hsl(var(--status-acquired))]"
            aria-hidden="true"
          />
        }
        title="COMPRA CONFIRMADA"
        description={`Obrigado! ${giftTitle} já está marcado como ADQUIRIDO.`}
      />
    );
  }

  if (view.kind === "cancelled") {
    return (
      <ResultCard
        icon={
          <XCircle className="size-6 text-muted-foreground" aria-hidden="true" />
        }
        title="Reserva cancelada"
        description="Sua reserva foi cancelada e o presente voltou a ficar disponível na lista."
      />
    );
  }

  if (view.kind === "expired") {
    return (
      <ResultCard
        icon={
          <Clock className="size-6 text-muted-foreground" aria-hidden="true" />
        }
        title="Reserva expirada"
        description="O prazo desta reserva terminou e o presente foi liberado. Escolha novamente na lista, se quiser."
      />
    );
  }

  if (view.kind === "postponed") {
    return (
      <ResultCard
        icon={
          <Clock className="size-6 text-muted-foreground" aria-hidden="true" />
        }
        title="Tudo bem!"
        description={`Sua reserva continua ativa até ${formatExpiry(
          expiresAt,
        )}. Volte a esta página quando concluir a compra.`}
      />
    );
  }

  return (
    <div className="space-y-6">
      {view.kind === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {view.message}
        </p>
      )}

      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="size-4" aria-hidden="true" />
        <span>
          Reserva válida até{" "}
          <time dateTime={expiresAt} className="font-medium text-foreground">
            {formatExpiry(expiresAt)}
          </time>
          .
        </span>
      </p>

      <div className="flex flex-col gap-3">
        <Button
          type="button"
          size="lg"
          onClick={handleConfirm}
          disabled={busy !== "none"}
          aria-busy={busy === "confirm"}
        >
          {busy === "confirm" && (
            <Loader2 className="animate-spin" aria-hidden="true" />
          )}
          {busy === "confirm" ? "Confirmando..." : "JÁ COMPREI ESTE PRESENTE"}
        </Button>

        <Button
          type="button"
          size="lg"
          variant="secondary"
          onClick={() => setView({ kind: "postponed" })}
          disabled={busy !== "none"}
        >
          AINDA NÃO COMPREI
        </Button>

        <Button
          type="button"
          size="lg"
          variant="outline"
          onClick={() => setCancelOpen(true)}
          disabled={busy !== "none"}
        >
          CANCELAR MINHA RESERVA
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        <Link
          href="/"
          className="text-primary underline-offset-4 hover:underline"
        >
          Voltar à lista de presentes
        </Link>
      </p>

      <Dialog
        open={cancelOpen}
        onOpenChange={(o) => {
          // Nao permite fechar enquanto o cancelamento esta em andamento.
          if (busy === "cancel") return;
          setCancelOpen(o);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancelar reserva?</DialogTitle>
            <DialogDescription>
              Ao cancelar, {giftTitle} voltará a ficar disponível para outras
              pessoas. Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelOpen(false)}
              disabled={busy === "cancel"}
            >
              Voltar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleCancel}
              disabled={busy !== "none"}
              aria-busy={busy === "cancel"}
            >
              {busy === "cancel" && (
                <Loader2 className="animate-spin" aria-hidden="true" />
              )}
              {busy === "cancel" ? "Cancelando..." : "Sim, cancelar reserva"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ResultCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        {icon}
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      <p className="text-muted-foreground">{description}</p>
      <Link
        href="/"
        className="inline-block text-primary underline-offset-4 hover:underline"
      >
        Voltar à lista de presentes
      </Link>
    </div>
  );
}
