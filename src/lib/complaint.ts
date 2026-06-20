/**
 * Complaint lifecycle + CAPA engine.
 *
 * This is the signature, framework-free module of the app: a pure state machine
 * and a set of deterministic derivations (severity → SLA, SLA breach status,
 * 5-Whys / fishbone helpers). It has no dependency on Prisma, Next, or the DOM,
 * so it is trivially unit-testable and reusable on both server and client.
 */

import { z } from "zod";

// ─── Domain unions ───────────────────────────────────────────────────────────

export const SEVERITIES = ["Critical", "Major", "Minor"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const STATUSES = [
  "OPEN",
  "TRIAGED",
  "INVESTIGATING",
  "ACTION_PLAN",
  "RESPONDED",
  "CLOSED",
  "REOPENED",
] as const;
export type ComplaintStatus = (typeof STATUSES)[number];

export const FISHBONE_CATEGORIES = [
  "Man",
  "Machine",
  "Method",
  "Material",
  "Measurement",
  "Environment",
] as const;
export type FishboneCategory = (typeof FISHBONE_CATEGORIES)[number];

export const CAPA_TYPES = ["corrective", "preventive"] as const;
export type CapaType = (typeof CAPA_TYPES)[number];

export const CAPA_STATUSES = ["open", "in_progress", "done"] as const;
export type CapaStatus = (typeof CAPA_STATUSES)[number];

// ─── Zod schemas (DB / API boundary validation) ──────────────────────────────

export const severitySchema = z.enum(SEVERITIES);
export const statusSchema = z.enum(STATUSES);
export const fishboneSchema = z.enum(FISHBONE_CATEGORIES);
export const capaTypeSchema = z.enum(CAPA_TYPES);
export const capaStatusSchema = z.enum(CAPA_STATUSES);

// ─── State machine ───────────────────────────────────────────────────────────

/**
 * Allowed forward (and reopen) transitions for the complaint lifecycle.
 *
 *   OPEN → TRIAGED → INVESTIGATING → ACTION_PLAN → RESPONDED → CLOSED
 *                                                                 │
 *                                                          REOPENED ┘
 *   REOPENED → INVESTIGATING (resume the investigation loop)
 *
 * A CLOSED complaint can only be REOPENED; a REOPENED one re-enters the
 * investigation. Everything else is rejected by {@link canTransition}.
 */
const TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  OPEN: ["TRIAGED"],
  TRIAGED: ["INVESTIGATING"],
  INVESTIGATING: ["ACTION_PLAN"],
  ACTION_PLAN: ["RESPONDED"],
  RESPONDED: ["CLOSED"],
  CLOSED: ["REOPENED"],
  REOPENED: ["INVESTIGATING"],
};

/** Returns the statuses a complaint may legally move to from `from`. */
export function nextStatuses(from: ComplaintStatus): ComplaintStatus[] {
  return TRANSITIONS[from] ?? [];
}

/** True iff moving `from` → `to` is a valid lifecycle transition. */
export function canTransition(from: ComplaintStatus, to: ComplaintStatus): boolean {
  return nextStatuses(from).includes(to);
}

export class InvalidTransitionError extends Error {
  constructor(
    public readonly from: ComplaintStatus,
    public readonly to: ComplaintStatus
  ) {
    super(`Invalid transition: ${from} → ${to}`);
    this.name = "InvalidTransitionError";
  }
}

/**
 * Validates a transition, throwing {@link InvalidTransitionError} when illegal.
 * Returns the target status on success so it composes in assignment position.
 */
export function assertTransition(
  from: ComplaintStatus,
  to: ComplaintStatus
): ComplaintStatus {
  if (!canTransition(from, to)) throw new InvalidTransitionError(from, to);
  return to;
}

/** True for terminal-but-reopenable closed complaints. */
export function isClosed(status: ComplaintStatus): boolean {
  return status === "CLOSED";
}

// ─── Severity → SLA derivation ───────────────────────────────────────────────

/** SLA resolution windows, in calendar days, keyed by severity. */
export const SLA_DAYS: Record<Severity, number> = {
  Critical: 3,
  Major: 7,
  Minor: 14,
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The SLA due date = createdAt + the severity's window. */
export function slaDueDate(severity: Severity, createdAt: Date): Date {
  return new Date(createdAt.getTime() + SLA_DAYS[severity] * MS_PER_DAY);
}

/**
 * Suggests a severity from free-text complaint signals. Deterministic keyword
 * triage used as the default on the Triage tab — the analyst can override it.
 */
export function suggestSeverity(text: string): Severity {
  const t = text.toLowerCase();
  const critical = [
    "injury",
    "injured",
    "hurt",
    "fire",
    "burn",
    "recall",
    "contaminat",
    "safety",
    "hazard",
    "fda",
    "regulatory",
    "death",
  ];
  const major = [
    "broken",
    "defect",
    "leak",
    "malfunction",
    "stopped working",
    "not working",
    "failed",
    "missing part",
    "wrong",
  ];
  if (critical.some((k) => t.includes(k))) return "Critical";
  if (major.some((k) => t.includes(k))) return "Major";
  return "Minor";
}

// ─── SLA status (on-time / due-soon / breached) ──────────────────────────────

export type SlaState = "on-time" | "due-soon" | "breached" | "met";

export interface SlaStatus {
  state: SlaState;
  /** Whole days until due (negative if overdue). */
  daysRemaining: number;
  dueAt: Date;
}

/**
 * Computes SLA status for an open complaint relative to `now`.
 *
 * - `breached`  — past the due date.
 * - `due-soon`  — within 24h of the due date (inclusive).
 * - `on-time`   — comfortably before the due date.
 *
 * When the complaint is already closed, pass its `closedAt` to get a
 * historical verdict: `met` if it closed on/before the SLA, else `breached`.
 */
export function slaStatus(
  dueAt: Date,
  now: Date = new Date(),
  closedAt?: Date | null
): SlaStatus {
  if (closedAt) {
    return {
      state: closedAt.getTime() <= dueAt.getTime() ? "met" : "breached",
      daysRemaining: diffDays(dueAt, closedAt),
      dueAt,
    };
  }

  const msRemaining = dueAt.getTime() - now.getTime();
  const daysRemaining = diffDays(dueAt, now);

  let state: SlaState;
  if (msRemaining < 0) state = "breached";
  else if (msRemaining <= MS_PER_DAY) state = "due-soon";
  else state = "on-time";

  return { state, daysRemaining, dueAt };
}

/** True when an open complaint's SLA window has elapsed at `now`. */
export function isSlaBreached(
  dueAt: Date,
  now: Date = new Date(),
  closedAt?: Date | null
): boolean {
  return slaStatus(dueAt, now, closedAt).state === "breached";
}

/** Whole-day signed difference `(a - b)`, rounded toward zero by day. */
function diffDays(a: Date, b: Date): number {
  return Math.trunc((a.getTime() - b.getTime()) / MS_PER_DAY);
}

/** Resolution time in whole days between creation and closure. */
export function resolutionDays(createdAt: Date, closedAt: Date): number {
  return Math.max(0, Math.round((closedAt.getTime() - createdAt.getTime()) / MS_PER_DAY));
}

// ─── 5-Whys ──────────────────────────────────────────────────────────────────

export interface Why {
  order: number;
  text: string;
}

/**
 * Normalizes a 5-Whys chain: trims blanks, caps at 5, and re-numbers 1..n so
 * the stored `order` is always a dense, 1-based sequence.
 */
export function normalizeWhys(whys: { order?: number; text: string }[]): Why[] {
  return whys
    .filter((w) => w.text.trim().length > 0)
    .slice(0, 5)
    .map((w, i) => ({ order: i + 1, text: w.text.trim() }));
}

/** A 5-Whys chain is "complete" once it has reached the conventional depth of 5. */
export function isWhysComplete(whys: Why[]): boolean {
  return whys.length >= 5;
}

// ─── CAPA helpers ────────────────────────────────────────────────────────────

export interface CapaActionLike {
  type: CapaType;
  status: CapaStatus;
}

/**
 * Summarizes a CAPA action list: counts by type and completion progress.
 * A plan is "ready to respond" once it has at least one corrective AND one
 * preventive action — the minimum bar before drafting a customer response.
 */
export function summarizeCapa(actions: CapaActionLike[]) {
  const corrective = actions.filter((a) => a.type === "corrective").length;
  const preventive = actions.filter((a) => a.type === "preventive").length;
  const done = actions.filter((a) => a.status === "done").length;
  return {
    total: actions.length,
    corrective,
    preventive,
    done,
    completionPct:
      actions.length === 0 ? 0 : Math.round((done / actions.length) * 100),
    readyToRespond: corrective >= 1 && preventive >= 1,
  };
}
