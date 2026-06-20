"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, formatDate } from "@/lib/utils";
import {
  CAPA_STATUSES,
  CAPA_TYPES,
  summarizeCapa,
  type CapaStatus,
  type CapaType,
} from "@/lib/complaint";
import type { ActionDTO, ComplaintDTO } from "../types";
import { ListChecks, Plus, Trash2, ShieldCheck, Wrench } from "lucide-react";

const STATUS_LABEL: Record<CapaStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  done: "Done",
};

const STATUS_COLOR: Record<CapaStatus, string> = {
  open: "text-gray-700 bg-gray-100 border-gray-200",
  in_progress: "text-amber-700 bg-amber-50 border-amber-200",
  done: "text-green-700 bg-green-50 border-green-200",
};

/**
 * CAPA tab: corrective + preventive action plan. Shows a progress summary and a
 * gate ("ready to respond" once at least one corrective AND one preventive
 * action exist), lists actions with inline status cycling, and an add form.
 */
export function CapaTab({ complaint }: { complaint: ComplaintDTO }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [type, setType] = useState<CapaType>("corrective");
  const [description, setDescription] = useState("");
  const [owner, setOwner] = useState("");
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );

  const summary = summarizeCapa(
    complaint.actions.map((a) => ({
      type: a.type as CapaType,
      status: a.status as CapaStatus,
    }))
  );

  async function addAction() {
    if (!description.trim() || !owner.trim()) {
      toast.error("Description and owner are required");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          description,
          owner,
          dueDate: new Date(dueDate).toISOString(),
        }),
      });
      if (!res.ok) throw new Error("Add failed");
      toast.success(`${type === "corrective" ? "Corrective" : "Preventive"} action added`);
      setDescription("");
      setOwner("");
      router.refresh();
    } catch {
      toast.error("Could not add the action");
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(action: ActionDTO, status: CapaStatus) {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/complaints/${complaint.id}/actions/${action.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }
      );
      if (!res.ok) throw new Error("Update failed");
      router.refresh();
    } catch {
      toast.error("Could not update the action");
    } finally {
      setBusy(false);
    }
  }

  async function remove(action: ActionDTO) {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/complaints/${complaint.id}/actions/${action.id}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Action removed");
      router.refresh();
    } catch {
      toast.error("Could not remove the action");
    } finally {
      setBusy(false);
    }
  }

  const corrective = complaint.actions.filter((a) => a.type === "corrective");
  const preventive = complaint.actions.filter((a) => a.type === "preventive");

  return (
    <div className="space-y-5">
      {/* Summary */}
      <Card>
        <CardHeader
          title="CAPA progress"
          subtitle="Corrective fixes the issue now; preventive stops it recurring"
          icon={ListChecks}
          action={
            <Badge
              className={
                summary.readyToRespond
                  ? "text-green-700 bg-green-50 border-green-200"
                  : "text-amber-700 bg-amber-50 border-amber-200"
              }
            >
              {summary.readyToRespond ? "Ready to respond" : "Needs both action types"}
            </Badge>
          }
        />
        <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
          <SummaryStat label="Corrective" value={summary.corrective} />
          <SummaryStat label="Preventive" value={summary.preventive} />
          <SummaryStat label="Completed" value={`${summary.done}/${summary.total}`} />
          <SummaryStat label="Progress" value={`${summary.completionPct}%`} />
        </div>
        <div className="px-5 pb-5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-rose-500 transition-all"
              style={{ width: `${summary.completionPct}%` }}
            />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ActionColumn
          title="Corrective actions"
          icon={Wrench}
          actions={corrective}
          busy={busy}
          onSetStatus={setStatus}
          onRemove={remove}
        />
        <ActionColumn
          title="Preventive actions"
          icon={ShieldCheck}
          actions={preventive}
          busy={busy}
          onSetStatus={setStatus}
          onRemove={remove}
        />
      </div>

      {/* Add form */}
      <Card>
        <CardHeader title="Add CAPA action" icon={Plus} />
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap gap-2">
            {CAPA_TYPES.map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={cn(
                  "rounded-lg border px-4 py-2 text-sm font-medium capitalize transition-colors",
                  type === t
                    ? "border-rose-500 bg-rose-50 text-rose-700"
                    : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Describe the action to take…"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
          />
          <div className="flex flex-wrap gap-3">
            <input
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="Owner"
              className="flex-1 min-w-[10rem] rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
            />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
            />
            <button
              onClick={addAction}
              disabled={busy}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
            >
              Add action
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function SummaryStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-0.5 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function ActionColumn({
  title,
  icon: Icon,
  actions,
  busy,
  onSetStatus,
  onRemove,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  actions: ActionDTO[];
  busy: boolean;
  onSetStatus: (a: ActionDTO, s: CapaStatus) => void;
  onRemove: (a: ActionDTO) => void;
}) {
  return (
    <Card>
      <CardHeader title={title} icon={Icon} />
      <div className="space-y-3 p-5">
        {actions.length === 0 ? (
          <p className="text-sm text-gray-400">No actions yet.</p>
        ) : (
          actions.map((a) => (
            <div key={a.id} className="rounded-lg border border-gray-100 bg-gray-50/60 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm text-gray-800">{a.description}</p>
                <button
                  onClick={() => onRemove(a)}
                  disabled={busy}
                  className="flex-shrink-0 text-gray-400 hover:text-rose-600 disabled:opacity-50"
                  aria-label="Remove action"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                <span>{a.owner}</span>
                <span>·</span>
                <span>due {formatDate(a.dueDate)}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CAPA_STATUSES.map((s) => (
                  <button
                    key={s}
                    onClick={() => onSetStatus(a, s)}
                    disabled={busy}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors disabled:opacity-50",
                      a.status === s
                        ? STATUS_COLOR[s]
                        : "border-gray-200 bg-white text-gray-400 hover:bg-gray-50"
                    )}
                  >
                    {STATUS_LABEL[s]}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
