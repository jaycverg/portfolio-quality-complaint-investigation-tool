"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FileText,
  Stethoscope,
  Search,
  ListChecks,
  Mail,
  History,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { nextStatuses, type ComplaintStatus } from "@/lib/complaint";
import { statusLabel } from "@/lib/utils";
import type { ComplaintDTO } from "./types";
import { DetailsTab } from "./tabs/details-tab";
import { TriageTab } from "./tabs/triage-tab";
import { InvestigationTab } from "./tabs/investigation-tab";
import { CapaTab } from "./tabs/capa-tab";
import { ResponseTab } from "./tabs/response-tab";
import { AuditTab } from "./tabs/audit-tab";

const TABS = [
  { id: "details", label: "Details", icon: FileText },
  { id: "triage", label: "Triage", icon: Stethoscope },
  { id: "investigation", label: "Investigation", icon: Search },
  { id: "capa", label: "CAPA", icon: ListChecks },
  { id: "response", label: "Response", icon: Mail },
  { id: "audit", label: "Audit", icon: History },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function ComplaintDetail({ complaint }: { complaint: ComplaintDTO }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("details");
  const [advancing, setAdvancing] = useState(false);

  const transitions = nextStatuses(complaint.status as ComplaintStatus);

  async function advance(to: ComplaintStatus) {
    setAdvancing(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Transition failed");
      }
      toast.success(`Advanced to ${statusLabel(to)}`);
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Transition failed");
    } finally {
      setAdvancing(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Lifecycle advance bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-3 shadow-sm">
        <span className="text-sm text-gray-500">Lifecycle:</span>
        <span className="text-sm font-medium text-gray-900">
          {statusLabel(complaint.status)}
        </span>
        {transitions.length > 0 ? (
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs text-gray-400">Advance to:</span>
            {transitions.map((to) => (
              <button
                key={to}
                onClick={() => advance(to)}
                disabled={advancing}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50",
                  to === "REOPENED"
                    ? "border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
                    : "bg-rose-600 text-white hover:bg-rose-700"
                )}
              >
                {statusLabel(to)}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        ) : (
          <span className="ml-auto text-xs text-gray-400">No further transitions</span>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1 overflow-x-auto">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors",
                tab === id
                  ? "border-rose-600 text-rose-700"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      <div>
        {tab === "details" && <DetailsTab complaint={complaint} />}
        {tab === "triage" && <TriageTab complaint={complaint} />}
        {tab === "investigation" && <InvestigationTab complaint={complaint} />}
        {tab === "capa" && <CapaTab complaint={complaint} />}
        {tab === "response" && <ResponseTab complaint={complaint} />}
        {tab === "audit" && <AuditTab complaint={complaint} />}
      </div>
    </div>
  );
}
