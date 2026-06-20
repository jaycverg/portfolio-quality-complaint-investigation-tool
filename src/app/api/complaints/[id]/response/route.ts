import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { draftResponseLetter } from "@/lib/ai";
import type { CapaType } from "@/lib/complaint";

/**
 * POST /api/complaints/:id/response — generate (not persist) a response-letter
 * draft. Works fully offline with a deterministic template; polishes with a
 * model when an API key is configured. Saving the draft is done via PATCH.
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const complaint = await prisma.complaint.findUnique({
    where: { id },
    include: { actions: true },
  });
  if (!complaint) {
    return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
  }

  const draft = await draftResponseLetter({
    ref: complaint.ref,
    customer: complaint.customer,
    product: complaint.product,
    description: complaint.description,
    severity: complaint.severity,
    rootCause: complaint.rootCause,
    actions: complaint.actions.map((a) => ({
      type: a.type as CapaType,
      description: a.description,
    })),
  });

  return NextResponse.json(draft);
}
