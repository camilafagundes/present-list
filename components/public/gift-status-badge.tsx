import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { GiftStatus } from "@/lib/types/database";

const STATUS_MAP: Record<GiftStatus, { label: string; className: string }> = {
  available: { label: "DISPONÍVEL", className: "status-available" },
  reserved: { label: "RESERVADO", className: "status-reserved" },
  acquired: { label: "ADQUIRIDO", className: "status-acquired" },
  inactive: { label: "INDISPONÍVEL", className: "status-acquired" },
};

export function GiftStatusBadge({ status }: { status: GiftStatus }) {
  const { label, className } = STATUS_MAP[status];
  return (
    <Badge variant="outline" className={cn("border-transparent", className)}>
      {label}
    </Badge>
  );
}
