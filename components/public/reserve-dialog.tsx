"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { reserveInputSchema } from "@/lib/validations/reservation";
import {
  markRedirectedAction,
  reserveGiftAction,
} from "@/lib/reservations/actions";
import { saveReservationToken } from "@/lib/reservations/storage";

const REDIRECT_NOTICE =
  "Você será encaminhado para o site da loja. Após concluir a compra, retorne para confirmar que o presente foi adquirido.";

type Phase =
  | { kind: "form" }
  | { kind: "success"; token: string; expiresAt: string; purchaseUrl: string }
  | { kind: "conflict"; message: string }
  | { kind: "error"; message: string };

function formatExpiry(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function ReserveDialog({
  giftId,
  giftSlug,
  giftTitle,
  privacyNotice,
  triggerLabel = "ESCOLHER PRESENTE",
  triggerClassName,
  triggerSize = "default",
}: {
  giftId: string;
  giftSlug: string;
  giftTitle: string;
  privacyNotice?: string | null;
  triggerLabel?: string;
  triggerClassName?: string;
  triggerSize?: "default" | "lg";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: "form" });

  const resetState = useCallback(() => {
    setName("");
    setFieldError(null);
    setSubmitting(false);
    setPhase({ kind: "form" });
  }, []);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      setOpen(next);
      if (!next) {
        // Reinicia o estado ao fechar para uma proxima escolha limpa.
        resetState();
      }
    },
    [resetState],
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Protecao contra multiplos cliques / envios duplicados.
    if (submitting) return;

    setFieldError(null);
    const parsed = reserveInputSchema.safeParse({ giftId, name });
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path[0] === "name");
      setFieldError(issue?.message ?? "Dados inválidos.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await reserveGiftAction({
        giftId,
        name: parsed.data.name,
      });
      if (result.ok) {
        saveReservationToken(giftSlug, result.token);
        setPhase({
          kind: "success",
          token: result.token,
          expiresAt: result.expiresAt,
          purchaseUrl: result.purchaseUrl,
        });
      } else if (result.code === "conflict") {
        setPhase({ kind: "conflict", message: result.message });
      } else {
        setPhase({ kind: "error", message: result.message });
      }
    } catch {
      setPhase({
        kind: "error",
        message: "Falha de conexão. Verifique sua internet e tente novamente.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  function handleStoreClick(token: string) {
    // Fire-and-forget: registra o redirecionamento sem bloquear a navegacao.
    // NUNCA registramos o token em log/analytics.
    void markRedirectedAction(token);
  }

  function handleConflictRefresh() {
    handleOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          size={triggerSize}
          className={cn(triggerClassName)}
          type="button"
        >
          {triggerLabel}
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-md">
        {phase.kind === "form" && (
          <form onSubmit={handleSubmit} noValidate>
            <DialogHeader>
              <DialogTitle>Reservar presente</DialogTitle>
              <DialogDescription>
                Você está reservando{" "}
                <span className="font-medium text-foreground">{giftTitle}</span>
                .
              </DialogDescription>
            </DialogHeader>

            <div className="mt-4 space-y-2">
              <Label htmlFor="reserve-name">Seu nome (opcional)</Label>
              <Input
                id="reserve-name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                autoComplete="name"
                placeholder="Como você gostaria de ser identificado(a)"
                disabled={submitting}
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={
                  fieldError ? "reserve-name-error" : "reserve-privacy"
                }
              />
              {fieldError && (
                <p
                  id="reserve-name-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {fieldError}
                </p>
              )}
              {privacyNotice && (
                <p
                  id="reserve-privacy"
                  className="text-xs text-muted-foreground"
                >
                  {privacyNotice}
                </p>
              )}
            </div>

            <DialogFooter className="mt-6">
              <Button type="submit" disabled={submitting} aria-busy={submitting}>
                {submitting && (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                )}
                {submitting ? "Reservando..." : "CONFIRMAR ESCOLHA"}
              </Button>
            </DialogFooter>
          </form>
        )}

        {phase.kind === "success" && (
          <div>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2
                  className="size-5 text-[hsl(var(--status-reserved))]"
                  aria-hidden="true"
                />
                Presente reservado!
              </DialogTitle>
              <DialogDescription>
                Sua reserva está garantida temporariamente.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-4 space-y-4">
              <p className="flex items-center gap-2 text-sm">
                <Clock
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>
                  Válida até{" "}
                  <time dateTime={phase.expiresAt} className="font-medium">
                    {formatExpiry(phase.expiresAt)}
                  </time>
                  .
                </span>
              </p>

              <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
                {REDIRECT_NOTICE}
              </p>

              <a
                href={phase.purchaseUrl}
                target="_blank"
                rel="noreferrer"
                referrerPolicy="no-referrer"
                onClick={() => handleStoreClick(phase.token)}
                className={cn(buttonVariants({ size: "lg" }), "w-full")}
              >
                <ExternalLink aria-hidden="true" />
                Acessar a loja
              </a>

              <div className="flex flex-col gap-1 border-t pt-3 text-sm">
                <Link
                  href={`/confirmar/${phase.token}`}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  Já comprou? Confirmar presente
                </Link>
                <p className="text-xs text-muted-foreground">
                  Guarde este link para confirmar ou cancelar sua reserva depois.
                </p>
              </div>
            </div>
          </div>
        )}

        {phase.kind === "conflict" && (
          <div>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle
                  className="size-5 text-[hsl(var(--status-reserved))]"
                  aria-hidden="true"
                />
                Presente indisponível
              </DialogTitle>
              <DialogDescription>{phase.message}</DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-6">
              <Button type="button" onClick={handleConflictRefresh}>
                Atualizar catálogo
              </Button>
            </DialogFooter>
          </div>
        )}

        {phase.kind === "error" && (
          <div>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle
                  className="size-5 text-destructive"
                  aria-hidden="true"
                />
                Não foi possível reservar
              </DialogTitle>
              <DialogDescription>{phase.message}</DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPhase({ kind: "form" })}
              >
                Tentar novamente
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
