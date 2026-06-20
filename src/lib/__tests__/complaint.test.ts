import { describe, it, expect } from "vitest";
import {
  canTransition,
  nextStatuses,
  assertTransition,
  InvalidTransitionError,
  slaDueDate,
  SLA_DAYS,
  slaStatus,
  isSlaBreached,
  suggestSeverity,
  resolutionDays,
  normalizeWhys,
  isWhysComplete,
  summarizeCapa,
} from "@/lib/complaint";

const day = 24 * 60 * 60 * 1000;

describe("lifecycle state machine", () => {
  it("allows the canonical forward path step by step", () => {
    expect(canTransition("OPEN", "TRIAGED")).toBe(true);
    expect(canTransition("TRIAGED", "INVESTIGATING")).toBe(true);
    expect(canTransition("INVESTIGATING", "ACTION_PLAN")).toBe(true);
    expect(canTransition("ACTION_PLAN", "RESPONDED")).toBe(true);
    expect(canTransition("RESPONDED", "CLOSED")).toBe(true);
  });

  it("rejects skipping stages and going backwards", () => {
    expect(canTransition("OPEN", "INVESTIGATING")).toBe(false);
    expect(canTransition("OPEN", "CLOSED")).toBe(false);
    expect(canTransition("INVESTIGATING", "TRIAGED")).toBe(false);
    expect(canTransition("CLOSED", "RESPONDED")).toBe(false);
  });

  it("supports the reopen loop: CLOSED → REOPENED → INVESTIGATING", () => {
    expect(canTransition("CLOSED", "REOPENED")).toBe(true);
    expect(canTransition("REOPENED", "INVESTIGATING")).toBe(true);
    expect(nextStatuses("REOPENED")).toEqual(["INVESTIGATING"]);
  });

  it("assertTransition returns target on success and throws on illegal move", () => {
    expect(assertTransition("OPEN", "TRIAGED")).toBe("TRIAGED");
    expect(() => assertTransition("OPEN", "CLOSED")).toThrow(InvalidTransitionError);
  });
});

describe("severity → SLA derivation", () => {
  it("uses the documented day windows per severity", () => {
    expect(SLA_DAYS).toEqual({ Critical: 3, Major: 7, Minor: 14 });
  });

  it("computes the due date as createdAt + window", () => {
    const created = new Date("2026-06-01T00:00:00Z");
    expect(slaDueDate("Critical", created)).toEqual(new Date("2026-06-04T00:00:00Z"));
    expect(slaDueDate("Major", created)).toEqual(new Date("2026-06-08T00:00:00Z"));
    expect(slaDueDate("Minor", created)).toEqual(new Date("2026-06-15T00:00:00Z"));
  });

  it("suggestSeverity escalates on safety keywords, defaults to Minor", () => {
    expect(suggestSeverity("Customer reported an injury and possible recall")).toBe("Critical");
    expect(suggestSeverity("The latch is broken and the unit failed")).toBe("Major");
    expect(suggestSeverity("Packaging looked a little scuffed")).toBe("Minor");
  });
});

describe("SLA breach calculation", () => {
  const due = new Date("2026-06-10T12:00:00Z");

  it("flags breached once now is past the due date", () => {
    const after = new Date("2026-06-11T12:00:00Z");
    expect(isSlaBreached(due, after)).toBe(true);
    expect(slaStatus(due, after).state).toBe("breached");
    expect(slaStatus(due, after).daysRemaining).toBe(-1);
  });

  it("flags due-soon within 24h and on-time otherwise", () => {
    const within = new Date("2026-06-10T00:00:00Z"); // 12h before
    const comfortable = new Date("2026-06-07T12:00:00Z"); // 3 days before
    expect(slaStatus(due, within).state).toBe("due-soon");
    expect(slaStatus(due, comfortable).state).toBe("on-time");
    expect(isSlaBreached(due, comfortable)).toBe(false);
  });

  it("gives a historical verdict for closed complaints via closedAt", () => {
    const onTimeClose = new Date("2026-06-09T00:00:00Z");
    const lateClose = new Date("2026-06-12T00:00:00Z");
    expect(slaStatus(due, new Date(), onTimeClose).state).toBe("met");
    expect(slaStatus(due, new Date(), lateClose).state).toBe("breached");
  });

  it("resolutionDays rounds to whole days and never goes negative", () => {
    const created = new Date("2026-06-01T00:00:00Z");
    expect(resolutionDays(created, new Date(created.getTime() + 5 * day))).toBe(5);
    expect(resolutionDays(created, created)).toBe(0);
  });
});

describe("5-Whys normalization", () => {
  it("drops blanks, caps at 5, and re-numbers densely", () => {
    const result = normalizeWhys([
      { text: "  surface scratched  " },
      { text: "" },
      { text: "handling damage" },
      { text: "no protective film" },
      { text: "spec omitted film" },
      { text: "review gap" },
      { text: "overflow — should be cut" },
    ]);
    expect(result).toHaveLength(5);
    expect(result.map((w) => w.order)).toEqual([1, 2, 3, 4, 5]);
    expect(result[0].text).toBe("surface scratched");
    expect(isWhysComplete(result)).toBe(true);
  });

  it("reports incomplete chains", () => {
    expect(isWhysComplete(normalizeWhys([{ text: "one" }, { text: "two" }]))).toBe(false);
  });
});

describe("CAPA summary", () => {
  it("counts types, computes completion, and gates response readiness", () => {
    const summary = summarizeCapa([
      { type: "corrective", status: "done" },
      { type: "corrective", status: "in_progress" },
      { type: "preventive", status: "done" },
      { type: "preventive", status: "open" },
    ]);
    expect(summary.total).toBe(4);
    expect(summary.corrective).toBe(2);
    expect(summary.preventive).toBe(2);
    expect(summary.done).toBe(2);
    expect(summary.completionPct).toBe(50);
    expect(summary.readyToRespond).toBe(true);
  });

  it("is not ready to respond without both action types", () => {
    expect(summarizeCapa([{ type: "corrective", status: "done" }]).readyToRespond).toBe(false);
    expect(summarizeCapa([]).completionPct).toBe(0);
  });
});
