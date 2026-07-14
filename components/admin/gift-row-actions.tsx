"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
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
  deleteGiftAction,
  duplicateGiftAction,
  moveGiftOrderAction,
  setGiftActiveAction,
  setGiftStatusAction,
} from "@/lib/admin/gift-actions";
import type { GiftStatus } from "@/lib/types/database";

type Confirm = null | "archive" | "delete";

export function GiftRowActions({
  gift,
}: {
  gift: {
    id: string;
    title: string;
    slug: string;
    isActive: boolean;
    status: GiftStatus;
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<{ ok: boolean; message?: string }>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await fn();
      if (result.ok) {
        setConfirm(null);
        router.refresh();
      } else {
        setError(result.message ?? "Não foi possível concluir.");
      }
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      <IconButton
        label="Mover para cima"
        onClick={() => run(() => moveGiftOrderAction(gift.id, "up"))}
        disabled={busy}
      >
        <ArrowUp />
      </IconButton>
      <IconButton
        label="Mover para baixo"
        onClick={() => run(() => moveGiftOrderAction(gift.id, "down"))}
        disabled={busy}
      >
        <ArrowDown />
      </IconButton>

      <Button asChild variant="ghost" size="icon" aria-label="Editar">
        <Link href={`/admin/presentes/${gift.id}/editar`}>
          <Pencil />
        </Link>
      </Button>

      {gift.slug && (
        <Button asChild variant="ghost" size="icon" aria-label="Visualizar no catálogo">
          <Link href={`/presente/${gift.slug}`} target="_blank" rel="noreferrer">
            <ExternalLink />
          </Link>
        </Button>
      )}

      <IconButton
        label="Duplicar"
        onClick={() => run(() => duplicateGiftAction(gift.id))}
        disabled={busy}
      >
        <Copy />
      </IconButton>

      <IconButton
        label={gift.isActive ? "Inativar" : "Ativar"}
        onClick={() => run(() => setGiftActiveAction(gift.id, !gift.isActive))}
        disabled={busy}
      >
        {gift.isActive ? <EyeOff /> : <Eye />}
      </IconButton>

      {gift.status !== "inactive" && (
        <IconButton
          label="Arquivar"
          onClick={() => {
            setError(null);
            setConfirm("archive");
          }}
          disabled={busy}
        >
          <Archive />
        </IconButton>
      )}

      <IconButton
        label="Excluir"
        onClick={() => {
          setError(null);
          setConfirm("delete");
        }}
        disabled={busy}
      >
        <Trash2 className="text-destructive" />
      </IconButton>

      <Dialog
        open={confirm !== null}
        onOpenChange={(o) => {
          if (busy) return;
          if (!o) setConfirm(null);
        }}
      >
        <DialogContent className="max-w-md">
          {confirm === "archive" && (
            <>
              <DialogHeader>
                <DialogTitle>Arquivar presente?</DialogTitle>
                <DialogDescription>
                  &quot;{gift.title}&quot; ficará com status inativo e sairá do
                  catálogo público.
                </DialogDescription>
              </DialogHeader>
              <ConfirmFooter
                busy={busy}
                error={error}
                confirmLabel="Arquivar"
                onCancel={() => setConfirm(null)}
                onConfirm={() =>
                  run(() => setGiftStatusAction(gift.id, "inactive"))
                }
              />
            </>
          )}

          {confirm === "delete" && (
            <>
              <DialogHeader>
                <DialogTitle>Excluir presente?</DialogTitle>
                <DialogDescription>
                  Se houver histórico de reservas, o presente será apenas
                  arquivado (exclusão lógica). Sem histórico, ele será removido
                  definitivamente.
                </DialogDescription>
              </DialogHeader>
              <ConfirmFooter
                busy={busy}
                error={error}
                confirmLabel="Excluir"
                destructive
                onCancel={() => setConfirm(null)}
                onConfirm={() => run(() => deleteGiftAction(gift.id))}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </Button>
  );
}

function ConfirmFooter({
  busy,
  error,
  confirmLabel,
  destructive,
  onCancel,
  onConfirm,
}: {
  busy: boolean;
  error: string | null;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter className="mt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
          Voltar
        </Button>
        <Button
          type="button"
          variant={destructive ? "destructive" : "default"}
          onClick={onConfirm}
          disabled={busy}
          aria-busy={busy}
        >
          {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
          {confirmLabel}
        </Button>
      </DialogFooter>
    </>
  );
}
