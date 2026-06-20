import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import {
  assertTransition,
  statusSchema,
  InvalidTransitionError,
  type ComplaintStatus,
} from "@/lib/complaint";
import { statusLabel } from "@/lib/utils";

/** POST /api/complaints/:id/transition  { to: ComplaintStatus } */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = statusSchema.safeParse(body.to);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid target status" }, { status: 400 });
  }
  const to = parsed.data;

  const complaint = await prisma.complaint.findUnique({ where: { id } });
  if (!complaint) {
    return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
  }

  const from = complaint.status as ComplaintStatus;
  try {
    assertTransition(from, to);
  } catch (e) {
    if (e instanceof InvalidTransitionError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }

  const updated = await prisma.complaint.update({
    where: { id },
    data: {
      status: to,
      closedAt: to === "CLOSED" ? new Date() : to === "REOPENED" ? null : complaint.closedAt,
    },
  });

  await logAudit(
    id,
    to === "REOPENED" ? "REOPENED" : "STATUS_CHANGE",
    `${statusLabel(from)} → ${statusLabel(to)}`
  );

  return NextResponse.json(updated);
}
