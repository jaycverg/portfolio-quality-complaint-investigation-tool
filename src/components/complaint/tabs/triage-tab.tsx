"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  SEVERITIES,
  SLA_DAYS,
  slaDueDate,
  suggestSeverity,
  type Severity,
} from "@/lib/complaint";
import { formatDate } from "@/lib/utils";
import type { ComplaintDTO } from "../types";
import { Stethoscope, Sparkles } from "lucide-react";

export function TriageTab({ complaint }: { complaint: ComplaintDTO }) {
  const router = useRouter();
  const [severity, setSeverity] = useState<Severity>(complaint.severity as Severity);
  const [saving, setSaving] = useState(false);

  const suggested = suggestSeverity(complaint.description);
  const previewDue = slaDueDate(severity, new Date(complaint.createdAt));

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ severity }),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success("Triage saved; SLA recalculated");
      router.refresh();
    } catch {
      toast.error("Could not save triage");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Severity triage"
        subtitle="Severity drives the SLA resolution window"
        icon={Stethoscope}
      />
      <div className="p-5 space-y-5">
        <div className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-100 px-4 py-3">
          <Sparkles className="h-4 w-4 text-rose-500 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-rose-800">
            Suggested severity from the complaint text:{" "}
            <span className="font-semibold">{suggested}</span> (
            {SLA_DAYS[suggested]}-day SLA). You can override below.
          </p>
        </div>

        <div>
          <p className="text-xs uppercase tracking-wide text-gray-400 mb-2">Severity</p>
          <div className="flex flex-wrap gap-2">
            {SEVERITIES.map((s) => (
              <button
                key={s}
                onClick={() => setSeverity(s)}
                className={cn(
                  "rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
                  severity === s
                    ? "border-rose-500 bg-rose-50 text-rose-700"
                    : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                )}
              >
                {s}
                <span className="ml-1.5 text-xs text-gray-400">{SLA_DAYS[s]}d</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-gray-100 bg-gray-50 px-4 py-3">
          <p className="text-sm text-gray-600">
            With <span className="font-medium text-gray-900">{severity}</span> severity,
            the SLA due date becomes{" "}
            <span className="font-medium text-gray-900">{formatDate(previewDue)}</span>{" "}
            (anchored to when the complaint was logged).
          </p>
        </div>

        <button
          onClick={save}
          disabled={saving || severity === complaint.severity}
          className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save triage"}
        </button>
      </div>
    </Card>
  );
}
