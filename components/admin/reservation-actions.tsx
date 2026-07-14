"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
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
  adminCancelReservationAction,
  adminConfirmReservationAction,
  adminReleaseGiftAction,
} from "@/lib/admin/actions";
import type { AdminReservation } from "@/lib/admin/types";

type ActionKind = "confirm" | "cancel" | "release";

const COPY: Record<
  ActionKind,
  { trigger: string; variant: "default" | "outline" | "destructive"; title: string; description: string; confirm: string }
> = {
  confirm: {
    trigger: "Confirmar aquisição",
    variant: "default",
    title: "Confirmar aquisição?",
    description:
      "A reserva será marcada como confirmada e o presente ficará como ADQUIRIDO.",
    confirm: "Confirmar aquisição",
  },
  cancel: {
    trigger: "Cancelar reserva",
    variant: "outline",
    title: "Cancelar reserva?",
    description:
      "A reserva será cancelada e o presente voltará a ficar disponível.",
    confirm: "Cancelar reserva",
  },
  release: {
    trigger: "Liberar presente",
    variant: "destructive",
    title: "Liberar presente?",
    description:
      "Qualquer reserva ativa deste presente será encerrada e ele voltará a ficar disponível.",
    confirm: "Liberar presente",
  },
};

export function ReservationActions({
  reservation,
}: {
  reservation: AdminReservation;
}) {
  const router = useRouter();
  const [action, setAction] = useState<ActionKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isActive = reservation.effectiveStatus === "active";
  const canRelease =
    !isActive && reservation.giftStatus === "reserved"; // presente travado

  async function run(kind: ActionKind) {
    if (busy) return; // impede multiplos cliques
    setBusy(true);
    setError(null);
    try {
      const result =
        kind === "confirm"
          ? await adminConfirmReservationAction(reservation.id)
          : kind === "cancel"
            ? await adminCancelReservationAction(reservation.id)
            : await adminReleaseGiftAction(reservation.giftId);

      if (result.ok) {
        setAction(null);
        router.refresh();
      } else {
        setError(result.message);
      }
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  const triggers: ActionKind[] = isActive
    ? ["confirm", "cancel"]
    : canRelease
      ? ["release"]
      : [];

  if (triggers.length === 0) {
    return (
      <span className="text-xs text-muted-foreground">Sem ações disponíveis</span>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {triggers.map((kind) => (
        <Button
          key={kind}
          type="button"
          size="sm"
          variant={COPY[kind].variant}
          onClick={() => {
            setError(null);
            setAction(kind);
          }}
        >
          {COPY[kind].trigger}
        </Button>
      ))}

      <Dialog
        open={action !== null}
        onOpenChange={(o) => {
          if (busy) return;
          if (!o) setAction(null);
        }}
      >
        <DialogContent className="max-w-md">
          {action && (
            <>
              <DialogHeader>
                <DialogTitle>{COPY[action].title}</DialogTitle>
                <DialogDescription>
                  {COPY[action].description}
                  <br />
                  <span className="mt-1 block font-medium text-foreground">
                    {reservation.giftTitle}
                  </span>
                </DialogDescription>
              </DialogHeader>

              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}

              <DialogFooter className="mt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAction(null)}
                  disabled={busy}
                >
                  Voltar
                </Button>
                <Button
                  type="button"
                  variant={COPY[action].variant}
                  onClick={() => run(action)}
                  disabled={busy}
                  aria-busy={busy}
                >
                  {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
                  {COPY[action].confirm}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
