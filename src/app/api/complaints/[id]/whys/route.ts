import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { normalizeWhys } from "@/lib/complaint";

const bodySchema = z.object({
  whys: z.array(z.object({ text: z.string() })),
});

/** PUT /api/complaints/:id/whys — replace the 5-Whys chain. */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid whys payload" }, { status: 400 });
  }

  const complaint = await prisma.complaint.findUnique({ where: { id } });
  if (!complaint) {
    return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
  }

  const normalized = normalizeWhys(parsed.data.whys);

  await prisma.$transaction([
    prisma.why.deleteMany({ where: { complaintId: id } }),
    prisma.why.createMany({
      data: normalized.map((w) => ({ complaintId: id, order: w.order, text: w.text })),
    }),
  ]);

  await logAudit(id, "EDIT", `5-Whys updated (${normalized.length} entries)`);

  const whys = await prisma.why.findMany({
    where: { complaintId: id },
    orderBy: { order: "asc" },
  });
  return NextResponse.json(whys);
}
