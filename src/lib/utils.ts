import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ComplaintStatus, Severity, SlaState } from "@/lib/complaint";

// ─── Tailwind class merging ──────────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  try {
    return twMerge(clsx(inputs));
  } catch {
    return inputs.filter(Boolean).join(" ");
  }
}

// ─── Formatting ──────────────────────────────────────────────────────────────

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

/** Human "in 3 days" / "2 days ago" relative phrasing for SLA countdowns. */
export function relativeDays(days: number): string {
  if (days === 0) return "today";
  if (days > 0) return `${days} day${days === 1 ? "" : "s"} left`;
  const overdue = Math.abs(days);
  return `${overdue} day${overdue === 1 ? "" : "s"} overdue`;
}

// ─── Status / severity color tokens ──────────────────────────────────────────

export function severityColor(severity: Severity | string): string {
  switch (severity) {
    case "Critical":
      return "text-rose-700 bg-rose-50 border-rose-200";
    case "Major":
      return "text-amber-700 bg-amber-50 border-amber-200";
    case "Minor":
      return "text-sky-700 bg-sky-50 border-sky-200";
    default:
      return "text-gray-600 bg-gray-50 border-gray-200";
  }
}

export function statusColor(status: ComplaintStatus | string): string {
  switch (status) {
    case "OPEN":
      return "text-gray-700 bg-gray-100 border-gray-200";
    case "TRIAGED":
      return "text-sky-700 bg-sky-50 border-sky-200";
    case "INVESTIGATING":
      return "text-indigo-700 bg-indigo-50 border-indigo-200";
    case "ACTION_PLAN":
      return "text-violet-700 bg-violet-50 border-violet-200";
    case "RESPONDED":
      return "text-teal-700 bg-teal-50 border-teal-200";
    case "CLOSED":
      return "text-green-700 bg-green-50 border-green-200";
    case "REOPENED":
      return "text-rose-700 bg-rose-50 border-rose-200";
    default:
      return "text-gray-600 bg-gray-50 border-gray-200";
  }
}

export function slaColor(state: SlaState | string): string {
  switch (state) {
    case "breached":
      return "text-rose-700 bg-rose-50 border-rose-200";
    case "due-soon":
      return "text-amber-700 bg-amber-50 border-amber-200";
    case "on-time":
      return "text-green-700 bg-green-50 border-green-200";
    case "met":
      return "text-green-700 bg-green-50 border-green-200";
    default:
      return "text-gray-600 bg-gray-50 border-gray-200";
  }
}

/** Pretty label for an UPPER_SNAKE status. */
export function statusLabel(status: string): string {
  return status
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
