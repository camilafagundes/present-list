"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { GiftImageUploader } from "@/components/admin/gift-image-uploader";
import { giftSchema, slugify, GIFT_STATUSES } from "@/lib/validations/gift";
import {
  createGiftAction,
  updateGiftAction,
} from "@/lib/admin/gift-actions";
import type { Category, Gift, GiftStatus } from "@/lib/types/database";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring";
const textareaClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring";

const STATUS_LABELS: Record<GiftStatus, string> = {
  available: "Disponível",
  reserved: "Reservado",
  acquired: "Adquirido",
  inactive: "Inativo",
};

type GiftFormValues = {
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  estimatedPrice: string;
  purchaseUrl: string;
  displayOrder: string;
  status: GiftStatus;
  isActive: boolean;
  imagePath: string;
};

function toDefaults(gift?: Gift | null): GiftFormValues {
  return {
    title: gift?.title ?? "",
    slug: gift?.slug ?? "",
    description: gift?.description ?? "",
    categoryId: gift?.category_id ?? "",
    estimatedPrice:
      gift?.estimated_price === null || gift?.estimated_price === undefined
        ? ""
        : String(gift.estimated_price),
    purchaseUrl: gift?.purchase_url ?? "",
    displayOrder: String(gift?.display_order ?? 0),
    status: gift?.status ?? "available",
    isActive: gift?.is_active ?? true,
    imagePath: gift?.image_path ?? "",
  };
}

export function GiftForm({
  mode,
  gift,
  categories,
}: {
  mode: "create" | "edit";
  gift?: Gift | null;
  categories: Category[];
}) {
  const router = useRouter();
  const previousImagePath = gift?.image_path ?? null;
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    getValues,
    formState: { errors },
  } = useForm<GiftFormValues>({ defaultValues: toDefaults(gift) });

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const imagePath = watch("imagePath");

  async function onSubmit(values: GiftFormValues) {
    if (submitting) return; // impede envio duplicado
    setFormError(null);

    // Validacao com Zod no cliente; o servidor revalida de forma autoritativa.
    const parsed = giftSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof GiftFormValues;
        setError(field, { message: issue.message });
      }
      return;
    }

    setSubmitting(true);
    try {
      const result =
        mode === "create"
          ? await createGiftAction(values)
          : await updateGiftAction(gift!.id, values, previousImagePath);

      if (result.ok) {
        router.push("/admin/presentes");
        router.refresh();
      } else if (result.code === "conflict") {
        setError("slug", { message: "Já existe um presente com esse slug." });
      } else if (result.code === "invalid_transition") {
        setFormError(
          "Não é possível tornar o presente disponível enquanto houver reserva ativa. Trate a reserva em Reservas.",
        );
      } else {
        setFormError(result.message);
      }
    } catch {
      setFormError("Falha de conexão. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Título *</Label>
          <Input
            id="title"
            {...register("title")}
            onBlur={() => {
              if (!getValues("slug")) {
                setValue("slug", slugify(getValues("title")), {
                  shouldValidate: false,
                });
              }
            }}
            aria-invalid={errors.title ? true : undefined}
          />
          {errors.title && (
            <p className="text-sm text-destructive">{errors.title.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="slug">Slug *</Label>
          <div className="flex gap-2">
            <Input id="slug" {...register("slug")} aria-invalid={errors.slug ? true : undefined} />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setValue("slug", slugify(getValues("title")), {
                  shouldValidate: true,
                })
              }
            >
              Gerar
            </Button>
          </div>
          {errors.slug && (
            <p className="text-sm text-destructive">{errors.slug.message}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Descrição</Label>
        <textarea
          id="description"
          rows={3}
          className={textareaClass}
          {...register("description")}
        />
        {errors.description && (
          <p className="text-sm text-destructive">{errors.description.message}</p>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="categoryId">Categoria</Label>
          <select id="categoryId" className={selectClass} {...register("categoryId")}>
            <option value="">Sem categoria</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.is_active ? "" : " (inativa)"}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="estimatedPrice">Valor estimado (R$)</Label>
          <Input
            id="estimatedPrice"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            {...register("estimatedPrice")}
            aria-invalid={errors.estimatedPrice ? true : undefined}
          />
          {errors.estimatedPrice && (
            <p className="text-sm text-destructive">
              {errors.estimatedPrice.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="purchaseUrl">URL de compra * (https)</Label>
        <Input
          id="purchaseUrl"
          type="url"
          placeholder="https://..."
          {...register("purchaseUrl")}
          aria-invalid={errors.purchaseUrl ? true : undefined}
        />
        {errors.purchaseUrl && (
          <p className="text-sm text-destructive">{errors.purchaseUrl.message}</p>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="status">Status</Label>
          <select id="status" className={selectClass} {...register("status")}>
            {GIFT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            Não é possível voltar para &quot;Disponível&quot; havendo reserva
            ativa não tratada.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="displayOrder">Ordem</Label>
          <Input
            id="displayOrder"
            type="number"
            min="0"
            step="1"
            className="max-w-32"
            {...register("displayOrder")}
            aria-invalid={errors.displayOrder ? true : undefined}
          />
          {errors.displayOrder && (
            <p className="text-sm text-destructive">
              {errors.displayOrder.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="isActive"
          checked={watch("isActive")}
          onCheckedChange={(v) => setValue("isActive", v === true)}
        />
        <Label htmlFor="isActive" className="cursor-pointer">
          Ativo (visível no catálogo público)
        </Label>
      </div>

      <GiftImageUploader
        value={imagePath || null}
        onChange={(path) => setValue("imagePath", path ?? "")}
      />

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={submitting} aria-busy={submitting}>
          {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
          {mode === "create" ? "Cadastrar presente" : "Salvar alterações"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/admin/presentes")}
          disabled={submitting}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
