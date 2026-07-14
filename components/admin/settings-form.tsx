"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { updateSiteSettingsAction } from "@/lib/admin/actions";
import { siteSettingsSchema } from "@/lib/validations/settings";
import type { AdminSiteSettings } from "@/lib/admin/queries";

const textareaClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring";

export function SettingsForm({ settings }: { settings: AdminSiteSettings }) {
  const router = useRouter();
  const [siteTitle, setSiteTitle] = useState(settings.siteTitle ?? "");
  const [introduction, setIntroduction] = useState(settings.introduction ?? "");
  const [privacyNotice, setPrivacyNotice] = useState(
    settings.privacyNotice ?? "",
  );
  const [reservationMinutes, setReservationMinutes] = useState(
    String(settings.reservationMinutes ?? 60),
  );
  const [showPrices, setShowPrices] = useState(settings.showPrices);
  const [showAcquired, setShowAcquired] = useState(settings.showAcquiredGifts);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return; // impede envios duplicados
    setError(null);
    setSaved(false);

    const input = {
      id: settings.id,
      siteTitle,
      introduction,
      privacyNotice,
      reservationMinutes,
      showPrices,
      showAcquiredGifts: showAcquired,
    };

    const parsed = siteSettingsSchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dados inválidos.");
      return;
    }

    setSaving(true);
    try {
      const result = await updateSiteSettingsAction(input);
      if (result.ok) {
        setSaved(true);
        router.refresh();
      } else {
        setError(result.message);
      }
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="site-title">Título da lista</Label>
        <Input
          id="site-title"
          value={siteTitle}
          maxLength={120}
          onChange={(e) => setSiteTitle(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="introduction">Introdução</Label>
        <textarea
          id="introduction"
          className={textareaClass}
          rows={3}
          maxLength={2000}
          value={introduction}
          onChange={(e) => setIntroduction(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="reservation-minutes">
          Prazo da reserva (minutos)
        </Label>
        <Input
          id="reservation-minutes"
          type="number"
          min={1}
          max={43200}
          inputMode="numeric"
          className="max-w-40"
          value={reservationMinutes}
          onChange={(e) => setReservationMinutes(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Tempo que uma reserva permanece válida antes de expirar.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="show-prices"
          checked={showPrices}
          onCheckedChange={(v) => setShowPrices(v === true)}
        />
        <Label htmlFor="show-prices" className="cursor-pointer">
          Exibir preços estimados no catálogo
        </Label>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="show-acquired"
          checked={showAcquired}
          onCheckedChange={(v) => setShowAcquired(v === true)}
        />
        <Label htmlFor="show-acquired" className="cursor-pointer">
          Exibir presentes já adquiridos
        </Label>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="privacy-notice">Aviso de privacidade</Label>
        <textarea
          id="privacy-notice"
          className={textareaClass}
          rows={3}
          maxLength={2000}
          value={privacyNotice}
          onChange={(e) => setPrivacyNotice(e.target.value)}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && !error && (
        <p className="flex items-center gap-2 text-sm text-[hsl(var(--status-acquired))]">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          Configurações salvas.
        </p>
      )}

      <div>
        <Button type="submit" disabled={saving} aria-busy={saving}>
          {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
          {saving ? "Salvando..." : "Salvar configurações"}
        </Button>
      </div>
    </form>
  );
}
