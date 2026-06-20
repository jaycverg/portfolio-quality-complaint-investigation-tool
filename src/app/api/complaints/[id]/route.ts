import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import {
  severitySchema,
  fishboneSchema,
  slaDueDate,
  type Severity,
} from "@/lib/complaint";

const patchSchema = z.object({
  severity: severitySchema.optional(),
  fishbone: fishboneSchema.optional(),
  rootCause: z.string().optional(),
  responseLetter: z.string().optional(),
});

/** PATCH /api/complaints/:id — triage / investigation field updates. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const complaint = await prisma.complaint.findUnique({ where: { id } });
  if (!complaint) {
    return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
  }

  const data = parsed.data;
  const audits: { action: string; detail: string }[] = [];

  // Recompute the SLA due date when severity changes — the clock is anchored
  // to the original createdAt so changing severity re-derives the deadline.
  let slaDueAt = complaint.slaDueAt;
  if (data.severity && data.severity !== complaint.severity) {
    slaDueAt = slaDueDate(data.severity as Severity, complaint.createdAt);
    audits.push({
      action: "TRIAGED",
      detail: `Severity ${complaint.severity} → ${data.severity}; SLA due ${slaDueAt.toDateString()}`,
    });
  }
  if (data.fishbone && data.fishbone !== complaint.fishbone) {
    audits.push({ action: "EDIT", detail: `Fishbone category set to ${data.fishbone}` });
  }
  if (data.rootCause !== undefined && data.rootCause !== complaint.rootCause) {
    audits.push({ action: "EDIT", detail: "Root cause statement updated" });
  }
  if (data.responseLetter !== undefined && data.responseLetter !== complaint.responseLetter) {
    audits.push({ action: "EDIT", detail: "Response letter draft saved" });
  }

  const updated = await prisma.complaint.update({
    where: { id },
    data: {
      severity: data.severity ?? complaint.severity,
      fishbone: data.fishbone ?? complaint.fishbone,
      rootCause: data.rootCause ?? complaint.rootCause,
      responseLetter: data.responseLetter ?? complaint.responseLetter,
      slaDueAt,
    },
  });

  for (const a of audits) await logAudit(id, a.action, a.detail);

  return NextResponse.json(updated);
}
