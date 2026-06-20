"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { summarizeCapa, type CapaStatus, type CapaType } from "@/lib/complaint";
import type { ComplaintDTO } from "../types";
import { Mail, Sparkles, Save } from "lucide-react";

const SOURCE_LABEL: Record<string, string> = {
  mock: "Offline template",
  anthropic: "Anthropic",
  openai: "OpenAI",
};

/**
 * Response tab: generate a customer response-letter draft (deterministic
 * template offline, model-polished when a key is configured), edit it, and save.
 * The "source" badge makes the dual AI mode visible to the reviewer.
 */
export function ResponseTab({ complaint }: { complaint: ComplaintDTO }) {
  const router = useRouter();
  const [letter, setLetter] = useState(complaint.responseLetter ?? "");
  const [source, setSource] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const summary = summarizeCapa(
    complaint.actions.map((a) => ({
      type: a.type as CapaType,
      status: a.status as CapaStatus,
    }))
  );

  async function generate() {
    setGenerating(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}/response`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Generation failed");
      const draft = (await res.json()) as { letter: string; source: string };
      setLetter(draft.letter);
      setSource(draft.source);
      toast.success(
        draft.source === "mock"
          ? "Draft generated (offline template)"
          : `Draft polished via ${SOURCE_LABEL[draft.source] ?? draft.source}`
      );
    } catch {
      toast.error("Could not generate the draft");
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ responseLetter: letter }),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success("Response letter saved");
      router.refresh();
    } catch {
      toast.error("Could not save the response");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Customer response letter"
        subtitle="Generate a draft from the root cause + CAPA, then edit and save"
        icon={Mail}
        action={
          source && (
            <Badge className="text-rose-700 bg-rose-50 border-rose-200">
              <Sparkles className="h-3 w-3" />
              {SOURCE_LABEL[source] ?? source}
            </Badge>
          )
        }
      />
      <div className="space-y-4 p-5">
        {!summary.readyToRespond && (
          <div className="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Tip: a complete CAPA plan (at least one corrective and one preventive
            action) makes for a stronger letter — the draft cites them directly.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={generate}
            disabled={generating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {generating ? "Generating…" : letter ? "Regenerate draft" : "Generate draft"}
          </button>
          <span className="text-xs text-gray-400">
            Works fully offline — no API key required.
          </span>
        </div>

        <textarea
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
          rows={18}
          placeholder="Generate a draft or write the customer response here…"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm leading-relaxed focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
        />

        <button
          onClick={save}
          disabled={saving || !letter.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Save response"}
        </button>
      </div>
    </Card>
  );
}
