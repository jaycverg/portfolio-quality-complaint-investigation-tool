"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  FISHBONE_CATEGORIES,
  isWhysComplete,
  normalizeWhys,
  type FishboneCategory,
} from "@/lib/complaint";
import type { ComplaintDTO } from "../types";
import { Search, Plus, Trash2, CheckCircle2 } from "lucide-react";

/**
 * Root-cause investigation tab: a 5-Whys ladder, a fishbone (Ishikawa) category
 * selector, and the final root-cause statement. The whys chain is persisted via
 * PUT /whys (which re-normalizes + re-numbers); fishbone and root cause go
 * through the complaint PATCH endpoint.
 */
export function InvestigationTab({ complaint }: { complaint: ComplaintDTO }) {
  const router = useRouter();
  const [whys, setWhys] = useState<string[]>(
    complaint.whys.length > 0 ? complaint.whys.map((w) => w.text) : [""]
  );
  const [fishbone, setFishbone] = useState<FishboneCategory | null>(
    (complaint.fishbone as FishboneCategory) ?? null
  );
  const [rootCause, setRootCause] = useState(complaint.rootCause ?? "");
  const [savingWhys, setSavingWhys] = useState(false);
  const [savingCause, setSavingCause] = useState(false);

  const normalized = normalizeWhys(whys.map((text) => ({ text })));
  const complete = isWhysComplete(normalized);

  function setWhy(i: number, value: string) {
    setWhys((prev) => prev.map((w, idx) => (idx === i ? value : w)));
  }
  function addWhy() {
    if (whys.length >= 5) return;
    setWhys((prev) => [...prev, ""]);
  }
  function removeWhy(i: number) {
    setWhys((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function saveWhys() {
    setSavingWhys(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}/whys`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whys: whys.map((text) => ({ text })) }),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success("5-Whys chain saved");
      router.refresh();
    } catch {
      toast.error("Could not save the 5-Whys chain");
    } finally {
      setSavingWhys(false);
    }
  }

  async function saveCause() {
    setSavingCause(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fishbone: fishbone ?? undefined,
          rootCause,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success("Root cause saved");
      router.refresh();
    } catch {
      toast.error("Could not save the root cause");
    } finally {
      setSavingCause(false);
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="5-Whys analysis"
          subtitle="Ask “why” iteratively until the underlying cause surfaces"
          icon={Search}
          action={
            <Badge
              className={
                complete
                  ? "text-green-700 bg-green-50 border-green-200"
                  : "text-amber-700 bg-amber-50 border-amber-200"
              }
            >
              {complete ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  Complete
                </>
              ) : (
                `${normalized.length}/5`
              )}
            </Badge>
          }
        />
        <div className="p-5 space-y-3">
          {whys.map((why, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-rose-100 text-xs font-semibold text-rose-700">
                {i + 1}
              </span>
              <input
                value={why}
                onChange={(e) => setWhy(i, e.target.value)}
                placeholder={i === 0 ? "Why did the problem occur?" : "…and why was that?"}
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
              />
              {whys.length > 1 && (
                <button
                  onClick={() => removeWhy(i)}
                  className="text-gray-400 hover:text-rose-600"
                  aria-label="Remove why"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}

          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={addWhy}
              disabled={whys.length >= 5}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add why
            </button>
            <button
              onClick={saveWhys}
              disabled={savingWhys}
              className="rounded-lg bg-rose-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {savingWhys ? "Saving…" : "Save chain"}
            </button>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Fishbone category & root cause"
          subtitle="Classify the cause (Ishikawa 6M) and state the confirmed root cause"
          icon={Search}
        />
        <div className="p-5 space-y-5">
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-gray-400">
              Fishbone category
            </p>
            <div className="flex flex-wrap gap-2">
              {FISHBONE_CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setFishbone(c)}
                  className={cn(
                    "rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors",
                    fishbone === c
                      ? "border-rose-500 bg-rose-50 text-rose-700"
                      : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-gray-400">
              Root cause statement
            </p>
            <textarea
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
              rows={3}
              placeholder="The confirmed underlying cause, in one or two sentences…"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
            />
          </div>

          <button
            onClick={saveCause}
            disabled={savingCause}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {savingCause ? "Saving…" : "Save root cause"}
          </button>
        </div>
      </Card>
    </div>
  );
}
