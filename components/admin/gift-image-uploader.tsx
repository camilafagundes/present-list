"use client";

import { useRef, useState } from "react";
import { ImageOff, Loader2, Upload, X } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { uploadGiftImageAction } from "@/lib/admin/gift-actions";
import { giftImageUrl } from "@/lib/catalog/images";
import {
  ALLOWED_IMAGE_MIME,
  validateImageFile,
} from "@/lib/storage/image";

export function GiftImageUploader({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (path: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewUrl = giftImageUrl(value);

  async function handleFile(file: File) {
    setError(null);
    // Validacao no cliente (o servidor revalida no upload).
    const check = validateImageFile({ type: file.type, size: file.size });
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await uploadGiftImageAction(formData);
      if (result.ok) {
        onChange(result.path);
      } else {
        setError(result.message);
      }
    } catch {
      setError("Falha no upload. Tente novamente.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="gift-image">Imagem</Label>

      <div className="flex items-start gap-4">
        <div className="relative aspect-[4/3] w-40 shrink-0 overflow-hidden rounded-lg bg-muted">
          {previewUrl ? (
            <Image
              src={previewUrl}
              alt="Pré-visualização do presente"
              fill
              sizes="160px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <ImageOff className="size-6" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            id="gift-image"
            type="file"
            accept={ALLOWED_IMAGE_MIME.join(",")}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Upload aria-hidden="true" />
            )}
            {value ? "Substituir imagem" : "Enviar imagem"}
          </Button>

          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={uploading}
              onClick={() => onChange(null)}
            >
              <X aria-hidden="true" />
              Remover
            </Button>
          )}

          <p className="text-xs text-muted-foreground">
            JPEG, PNG ou WEBP, até 5 MB.
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
