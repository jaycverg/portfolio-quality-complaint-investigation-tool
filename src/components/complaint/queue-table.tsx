"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SeverityPill, StatusPill, SlaPill } from "@/components/complaint/pills";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate, cn } from "@/lib/utils";
import { STATUSES, SEVERITIES, isSlaBreached } from "@/lib/complaint";
import { Search, Inbox } from "lucide-react";

export interface QueueRow {
  id: string;
  ref: string;
  customer: string;
  product: string;
  severity: string;
  status: string;
  slaDueAt: string;
  closedAt: string | null;
  createdAt: string;
}

export function QueueTable({ rows }: { rows: QueueRow[] }) {
  const [q, setQ] = useState("");
  const [severity, setSeverity] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [slaOnly, setSlaOnly] = useState(false);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (severity !== "all" && r.severity !== severity) return false;
      if (status !== "all" && r.status !== status) return false;
      if (
        slaOnly &&
        !isSlaBreached(
          new Date(r.slaDueAt),
          new Date(),
          r.closedAt ? new Date(r.closedAt) : null
        )
      )
        return false;
      if (needle) {
        const hay = `${r.ref} ${r.customer} ${r.product}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [rows, q, severity, status, slaOnly]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search ref, customer, product…"
            className="w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
          />
        </div>

        <Select label="Severity" value={severity} onChange={setSeverity} options={["all", ...SEVERITIES]} />
        <Select
          label="Status"
          value={status}
          onChange={setStatus}
          options={["all", ...STATUSES]}
        />

        <button
          onClick={() => setSlaOnly((v) => !v)}
          className={cn(
            "rounded-lg border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap",
            slaOnly
              ? "border-rose-300 bg-rose-50 text-rose-700"
              : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
          )}
        >
          Breached only
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No complaints match"
            message="Try clearing the filters or search term."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-gray-400 border-b border-gray-100">
                  <th className="px-5 py-3 font-medium">Ref</th>
                  <th className="px-5 py-3 font-medium">Customer / Product</th>
                  <th className="px-5 py-3 font-medium">Severity</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">SLA</th>
                  <th className="px-5 py-3 font-medium">Logged</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50/60">
                    <td className="px-5 py-3 font-mono text-xs text-gray-500">{r.ref}</td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-gray-900">{r.customer}</div>
                      <div className="text-xs text-gray-500">{r.product}</div>
                    </td>
                    <td className="px-5 py-3">
                      <SeverityPill severity={r.severity} />
                    </td>
                    <td className="px-5 py-3">
                      <StatusPill status={r.status} />
                    </td>
                    <td className="px-5 py-3">
                      <SlaPill dueAt={r.slaDueAt} closedAt={r.closedAt} />
                    </td>
                    <td className="px-5 py-3 text-gray-500 whitespace-nowrap">
                      {formatDate(r.createdAt)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/complaints/${r.id}`}
                        className="text-rose-600 hover:text-rose-700 font-medium whitespace-nowrap"
                      >
                        Open →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400">
        Showing {filtered.length} of {rows.length} complaints
      </p>
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o === "all" ? `All ${label.toLowerCase()}` : o.replace(/_/g, " ")}
        </option>
      ))}
    </select>
  );
}
