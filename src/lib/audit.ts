import { prisma } from "@/lib/db";

/**
 * Appends an entry to a complaint's immutable audit trail. The audit log is
 * append-only by convention — nothing in the app updates or deletes entries.
 */
export async function logAudit(
  complaintId: string,
  action: string,
  detail: string,
  actor = "QA Analyst"
) {
  return prisma.auditEntry.create({
    data: { complaintId, action, detail, actor },
  });
}
