"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Tags,
  X,
} from "lucide-react";
import { signOutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/presentes", label: "Presentes", icon: Gift, exact: false },
  { href: "/admin/categorias", label: "Categorias", icon: Tags, exact: false },
  {
    href: "/admin/reservas",
    label: "Reservas",
    icon: CalendarClock,
    exact: false,
  },
  {
    href: "/admin/configuracoes",
    label: "Configurações",
    icon: Settings,
    exact: false,
  },
] as const;

function isActive(pathname: string, href: string, exact: boolean) {
  return exact ? pathname === href : pathname.startsWith(href);
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1" aria-label="Navegação administrativa">
      {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
        const active = isActive(pathname, href, exact);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function LogoutForm() {
  return (
    <form action={signOutAction}>
      <Button type="submit" variant="outline" size="sm" className="w-full">
        <LogOut className="size-4" aria-hidden="true" />
        Sair
      </Button>
    </form>
  );
}

export function AdminNav({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Sidebar — desktop */}
      <aside className="hidden w-60 shrink-0 flex-col border-r bg-background md:flex">
        <div className="flex h-16 items-center border-b px-4 font-semibold">
          Administração
        </div>
        <div className="flex flex-1 flex-col justify-between p-3">
          <NavLinks />
          <div className="flex flex-col gap-2 border-t pt-3">
            {email && (
              <span className="truncate px-3 text-xs text-muted-foreground">
                {email}
              </span>
            )}
            <LogoutForm />
          </div>
        </div>
      </aside>

      {/* Top bar — mobile */}
      <header className="flex h-14 items-center justify-between border-b px-4 md:hidden">
        <Link href="/admin" className="font-semibold">
          Administração
        </Link>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Abrir menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </header>

      {/* Drawer — mobile */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute left-0 top-0 flex h-full w-72 max-w-[80%] flex-col bg-background shadow-lg">
            <div className="flex h-14 items-center justify-between border-b px-4">
              <span className="font-semibold">Administração</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Fechar menu"
                onClick={() => setOpen(false)}
              >
                <X className="size-5" aria-hidden="true" />
              </Button>
            </div>
            <div className="flex flex-1 flex-col justify-between p-3">
              <NavLinks onNavigate={() => setOpen(false)} />
              <div className="flex flex-col gap-2 border-t pt-3">
                {email && (
                  <span className="truncate px-3 text-xs text-muted-foreground">
                    {email}
                  </span>
                )}
                <LogoutForm />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
