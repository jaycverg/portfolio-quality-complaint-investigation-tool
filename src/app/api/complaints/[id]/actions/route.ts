import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { capaTypeSchema } from "@/lib/complaint";

const createSchema = z.object({
  type: capaTypeSchema,
  description: z.string().min(1),
  owner: z.string().min(1),
  dueDate: z.string(), // ISO date
});

/** POST /api/complaints/:id/actions — add a CAPA action. */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const complaint = await prisma.complaint.findUnique({ where: { id } });
  if (!complaint) {
    return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
  }

  const action = await prisma.capaAction.create({
    data: {
      complaintId: id,
      type: parsed.data.type,
      description: parsed.data.description,
      owner: parsed.data.owner,
      status: "open",
      dueDate: new Date(parsed.data.dueDate),
    },
  });

  await logAudit(
    id,
    "EDIT",
    `Added ${parsed.data.type} action owned by ${parsed.data.owner}`
  );

  return NextResponse.json(action, { status: 201 });
}
