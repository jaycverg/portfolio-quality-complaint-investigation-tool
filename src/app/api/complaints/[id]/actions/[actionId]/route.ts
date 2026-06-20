import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { capaStatusSchema } from "@/lib/complaint";

const patchSchema = z.object({ status: capaStatusSchema });

/** PATCH /api/complaints/:id/actions/:actionId — update a CAPA action's status. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; actionId: string }> }
) {
  const { id, actionId } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const action = await prisma.capaAction.findFirst({
    where: { id: actionId, complaintId: id },
  });
  if (!action) {
    return NextResponse.json({ error: "Action not found" }, { status: 404 });
  }

  const updated = await prisma.capaAction.update({
    where: { id: actionId },
    data: { status: parsed.data.status },
  });

  await logAudit(
    id,
    "EDIT",
    `CAPA action marked ${parsed.data.status.replace("_", " ")}`
  );

  return NextResponse.json(updated);
}

/** DELETE /api/complaints/:id/actions/:actionId */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; actionId: string }> }
) {
  const { id, actionId } = await params;
  const action = await prisma.capaAction.findFirst({
    where: { id: actionId, complaintId: id },
  });
  if (!action) {
    return NextResponse.json({ error: "Action not found" }, { status: 404 });
  }
  await prisma.capaAction.delete({ where: { id: actionId } });
  await logAudit(id, "EDIT", "CAPA action removed");
  return NextResponse.json({ ok: true });
}
