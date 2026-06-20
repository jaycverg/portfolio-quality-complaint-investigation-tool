import { Badge } from "@/components/ui/badge";
import {
  severityColor,
  statusColor,
  slaColor,
  statusLabel,
  relativeDays,
} from "@/lib/utils";
import { slaStatus } from "@/lib/complaint";
import { AlertTriangle, Clock, CheckCircle2 } from "lucide-react";

export function SeverityPill({ severity }: { severity: string }) {
  return (
    <Badge className={severityColor(severity)}>
      {severity === "Critical" && <AlertTriangle className="h-3 w-3" />}
      {severity}
    </Badge>
  );
}

export function StatusPill({ status }: { status: string }) {
  return <Badge className={statusColor(status)}>{statusLabel(status)}</Badge>;
}

/**
 * SLA countdown pill. For open complaints it shows time remaining / overdue;
 * for closed ones it shows whether the SLA was met.
 */
export function SlaPill({
  dueAt,
  closedAt,
}: {
  dueAt: Date | string;
  closedAt?: Date | string | null;
}) {
  const due = typeof dueAt === "string" ? new Date(dueAt) : dueAt;
  const closed = closedAt
    ? typeof closedAt === "string"
      ? new Date(closedAt)
      : closedAt
    : null;

  const sla = slaStatus(due, new Date(), closed);

  if (sla.state === "met") {
    return (
      <Badge className={slaColor("met")}>
        <CheckCircle2 className="h-3 w-3" />
        SLA met
      </Badge>
    );
  }

  if (closed) {
    return (
      <Badge className={slaColor("breached")}>
        <AlertTriangle className="h-3 w-3" />
        SLA missed
      </Badge>
    );
  }

  return (
    <Badge className={slaColor(sla.state)}>
      <Clock className="h-3 w-3" />
      {relativeDays(sla.daysRemaining)}
    </Badge>
  );
}
