import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils";
import type { AuditDTO, ComplaintDTO } from "../types";
import {
  History,
  FilePlus,
  Stethoscope,
  ArrowRightLeft,
  Pencil,
  Mail,
  CheckCircle2,
  RotateCcw,
  Inbox,
} from "lucide-react";

/** Maps an audit action verb to an icon + accent color for the timeline. */
function actionStyle(action: string): {
  icon: React.ComponentType<{ className?: string }>;
  color: string;
} {
  switch (action) {
    case "CREATED":
      return { icon: FilePlus, color: "bg-gray-100 text-gray-500" };
    case "TRIAGED":
      return { icon: Stethoscope, color: "bg-sky-50 text-sky-500" };
    case "STATUS_CHANGE":
      return { icon: ArrowRightLeft, color: "bg-indigo-50 text-indigo-500" };
    case "RESPONDED":
      return { icon: Mail, color: "bg-teal-50 text-teal-500" };
    case "CLOSED":
      return { icon: CheckCircle2, color: "bg-green-50 text-green-500" };
    case "REOPENED":
      return { icon: RotateCcw, color: "bg-rose-50 text-rose-500" };
    default:
      return { icon: Pencil, color: "bg-rose-50 text-rose-400" };
  }
}

/** Read-only, append-only audit trail rendered as a vertical timeline. */
export function AuditTab({ complaint }: { complaint: ComplaintDTO }) {
  const entries: AuditDTO[] = complaint.audit;

  return (
    <Card>
      <CardHeader
        title="Audit trail"
        subtitle="Append-only history of every change to this complaint"
        icon={History}
      />
      {entries.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No history yet"
          message="Actions on this complaint will appear here."
        />
      ) : (
        <ol className="p-5">
          {entries.map((e, i) => {
            const { icon: Icon, color } = actionStyle(e.action);
            const last = i === entries.length - 1;
            return (
              <li key={e.id} className="relative flex gap-4 pb-6 last:pb-0">
                {!last && (
                  <span className="absolute left-[15px] top-9 bottom-0 w-px bg-gray-100" />
                )}
                <span
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${color}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 pt-1">
                  <p className="text-sm text-gray-800">{e.detail}</p>
                  <p className="mt-0.5 text-xs text-gray-400">
                    {e.actor} · {formatDateTime(e.at)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
