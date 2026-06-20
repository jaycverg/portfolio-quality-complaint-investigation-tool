import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/page-header";
import { QueueTable, type QueueRow } from "@/components/complaint/queue-table";

export const dynamic = "force-dynamic";

export default async function ComplaintsPage() {
  const complaints = await prisma.complaint.findMany({
    orderBy: { createdAt: "desc" },
  });

  const rows: QueueRow[] = complaints.map((c) => ({
    id: c.id,
    ref: c.ref,
    customer: c.customer,
    product: c.product,
    severity: c.severity,
    status: c.status,
    slaDueAt: c.slaDueAt.toISOString(),
    closedAt: c.closedAt ? c.closedAt.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
  }));

  return (
    <>
      <PageHeader
        title="Complaint Queue"
        subtitle={`${complaints.length} complaints across all stages`}
      />
      <div className="p-4 sm:p-8">
        <QueueTable rows={rows} />
      </div>
    </>
  );
}
