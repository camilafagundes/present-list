"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { categorySchema } from "@/lib/validations/category";
import { slugify } from "@/lib/validations/gift";
import {
  createCategoryAction,
  deleteCategoryAction,
  moveCategoryOrderAction,
  setCategoryActiveAction,
  updateCategoryAction,
} from "@/lib/admin/category-actions";
import type { Category } from "@/lib/types/database";

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  async function run(id: string, fn: () => Promise<{ ok: boolean; message?: string }>) {
    if (busyId) return;
    setBusyId(id);
    setRowError(null);
    try {
      const result = await fn();
      if (result.ok) router.refresh();
      else setRowError(result.message ?? "Não foi possível concluir.");
    } catch {
      setRowError("Falha de conexão. Tente novamente.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <CreateCategoryForm nextOrder={categories.length} onDone={() => router.refresh()} />

      {rowError && (
        <p role="alert" className="text-sm text-destructive">
          {rowError}
        </p>
      )}

      {categories.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Nenhuma categoria cadastrada ainda.
          </CardContent>
        </Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {categories.map((c) => (
            <li
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {c.name}
                  {!c.is_active && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      (inativa)
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-muted-foreground">/{c.slug}</p>
              </div>
              <div className="flex items-center gap-1">
                <IconBtn
                  label="Mover para cima"
                  disabled={busyId !== null}
                  onClick={() => run(c.id, () => moveCategoryOrderAction(c.id, "up"))}
                >
                  <ArrowUp />
                </IconBtn>
                <IconBtn
                  label="Mover para baixo"
                  disabled={busyId !== null}
                  onClick={() => run(c.id, () => moveCategoryOrderAction(c.id, "down"))}
                >
                  <ArrowDown />
                </IconBtn>
                <IconBtn
                  label={c.is_active ? "Inativar" : "Ativar"}
                  disabled={busyId !== null}
                  onClick={() =>
                    run(c.id, () => setCategoryActiveAction(c.id, !c.is_active))
                  }
                >
                  {c.is_active ? <EyeOff /> : <Eye />}
                </IconBtn>
                <IconBtn
                  label="Editar"
                  disabled={busyId !== null}
                  onClick={() => setEditing(c)}
                >
                  <Pencil />
                </IconBtn>
                <IconBtn
                  label="Excluir"
                  disabled={busyId !== null}
                  onClick={() => {
                    setRowError(null);
                    setDeleting(c);
                  }}
                >
                  <Trash2 className="text-destructive" />
                </IconBtn>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Editar */}
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-md">
          {editing && (
            <EditCategoryForm
              category={editing}
              onClose={() => setEditing(null)}
              onDone={() => {
                setEditing(null);
                router.refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Excluir */}
      <Dialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="max-w-md">
          {deleting && (
            <DeleteCategoryConfirm
              category={deleting}
              onClose={() => setDeleting(null)}
              onDone={() => {
                setDeleting(null);
                router.refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function IconBtn({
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

function CreateCategoryForm({
  nextOrder,
  onDone,
}: {
  nextOrder: number;
  onDone: () => void;
}) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const input = {
      name,
      slug: slug || slugify(name),
      displayOrder: nextOrder,
      isActive: true,
    };
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dados inválidos.");
      return;
    }
    setBusy(true);
    try {
      const result = await createCategoryAction(input);
      if (result.ok) {
        setName("");
        setSlug("");
        onDone();
      } else {
        setError(result.message);
      }
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardContent className="p-4">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1">
            <Label htmlFor="cat-name">Nome</Label>
            <Input
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => !slug && setSlug(slugify(name))}
            />
          </div>
          <div className="flex flex-1 flex-col gap-1">
            <Label htmlFor="cat-slug">Slug</Label>
            <Input id="cat-slug" value={slug} onChange={(e) => setSlug(e.target.value)} />
          </div>
          <Button type="submit" disabled={busy} aria-busy={busy}>
            {busy ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Plus aria-hidden="true" />
            )}
            Adicionar
          </Button>
        </form>
        {error && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function EditCategoryForm({
  category,
  onClose,
  onDone,
}: {
  category: Category;
  onClose: () => void;
  onDone: () => void;
}) {
  const [name, setName] = useState(category.name);
  const [slug, setSlug] = useState(category.slug);
  const [displayOrder, setDisplayOrder] = useState(String(category.display_order));
  const [isActive, setIsActive] = useState(category.is_active);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const input = { name, slug, displayOrder, isActive };
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dados inválidos.");
      return;
    }
    setBusy(true);
    try {
      const result = await updateCategoryAction(category.id, input);
      if (result.ok) onDone();
      else setError(result.message);
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <DialogHeader>
        <DialogTitle>Editar categoria</DialogTitle>
        <DialogDescription>Atualize os dados da categoria.</DialogDescription>
      </DialogHeader>
      <div className="mt-4 flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Label htmlFor="edit-cat-name">Nome</Label>
          <Input id="edit-cat-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="edit-cat-slug">Slug</Label>
          <Input id="edit-cat-slug" value={slug} onChange={(e) => setSlug(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="edit-cat-order">Ordem</Label>
          <Input
            id="edit-cat-order"
            type="number"
            min="0"
            className="max-w-28"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="edit-cat-active"
            checked={isActive}
            onCheckedChange={(v) => setIsActive(v === true)}
          />
          <Label htmlFor="edit-cat-active" className="cursor-pointer">
            Ativa
          </Label>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter className="mt-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
          Cancelar
        </Button>
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
          Salvar
        </Button>
      </DialogFooter>
    </form>
  );
}

function DeleteCategoryConfirm({
  category,
  onClose,
  onDone,
}: {
  category: Category;
  onClose: () => void;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await deleteCategoryAction(category.id);
      if (result.ok) onDone();
      else setError(result.message);
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Excluir categoria?</DialogTitle>
        <DialogDescription>
          &quot;{category.name}&quot; será removida. Categorias vinculadas a
          presentes não podem ser excluídas — reatribua ou remova os presentes
          antes.
        </DialogDescription>
      </DialogHeader>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter className="mt-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
          Voltar
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={handleDelete}
          disabled={busy}
          aria-busy={busy}
        >
          {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
          Excluir
        </Button>
      </DialogFooter>
    </>
  );
}
