import { Card, CardHeader } from "@/components/ui/card";
import { formatDate, formatDateTime } from "@/lib/utils";
import { SLA_DAYS, type Severity } from "@/lib/complaint";
import type { ComplaintDTO } from "../types";
import { FileText } from "lucide-react";

export function DetailsTab({ complaint }: { complaint: ComplaintDTO }) {
  const rows: { label: string; value: string }[] = [
    { label: "Reference", value: complaint.ref },
    { label: "Customer", value: complaint.customer },
    { label: "Product", value: complaint.product },
    { label: "Severity", value: complaint.severity },
    {
      label: "SLA window",
      value: `${SLA_DAYS[complaint.severity as Severity] ?? "—"} days`,
    },
    { label: "Logged", value: formatDateTime(complaint.createdAt) },
    { label: "SLA due", value: formatDate(complaint.slaDueAt) },
    {
      label: "Closed",
      value: complaint.closedAt ? formatDate(complaint.closedAt) : "—",
    },
  ];

  return (
    <Card>
      <CardHeader title="Complaint details" icon={FileText} />
      <div className="p-5 space-y-5">
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-400 mb-1">
            Description
          </p>
          <p className="text-sm text-gray-800 leading-relaxed">{complaint.description}</p>
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {rows.map((r) => (
            <div key={r.label}>
              <dt className="text-xs uppercase tracking-wide text-gray-400">{r.label}</dt>
              <dd className="text-sm font-medium text-gray-900 mt-0.5">{r.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}
