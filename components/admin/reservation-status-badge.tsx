import { cn } from "@/lib/utils";
import type { ReservationStatus } from "@/lib/types/database";

const CONFIG: Record<ReservationStatus, { label: string; className: string }> = {
  active: {
    label: "Ativa",
    className: "bg-[hsl(var(--status-reserved)/0.15)] text-[hsl(var(--status-reserved))]",
  },
  confirmed: {
    label: "Confirmada",
    className:
      "bg-[hsl(var(--status-acquired)/0.15)] text-[hsl(var(--status-acquired))]",
  },
  cancelled: {
    label: "Cancelada",
    className: "bg-muted text-muted-foreground",
  },
  expired: {
    label: "Expirada",
    className: "bg-muted text-muted-foreground",
  },
};

export function ReservationStatusBadge({
  status,
}: {
  status: ReservationStatus;
}) {
  const { label, className } = CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-medium",
        className,
      )}
    >
      {label}
    </span>
  );
}
