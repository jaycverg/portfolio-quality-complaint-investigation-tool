import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/page-header";
import { SeverityPill, StatusPill, SlaPill } from "@/components/complaint/pills";
import { ComplaintDetail } from "@/components/complaint/complaint-detail";
import { ArrowLeft } from "lucide-react";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const complaint = await prisma.complaint.findUnique({
    where: { id },
    include: {
      whys: { orderBy: { order: "asc" } },
      actions: { orderBy: { createdAt: "asc" } },
      audit: { orderBy: { at: "desc" } },
    },
  });

  if (!complaint) notFound();

  // Serialize dates to plain strings for the client component boundary.
  const data = {
    id: complaint.id,
    ref: complaint.ref,
    customer: complaint.customer,
    product: complaint.product,
    description: complaint.description,
    severity: complaint.severity,
    status: complaint.status,
    fishbone: complaint.fishbone,
    rootCause: complaint.rootCause,
    responseLetter: complaint.responseLetter,
    createdAt: complaint.createdAt.toISOString(),
    slaDueAt: complaint.slaDueAt.toISOString(),
    closedAt: complaint.closedAt ? complaint.closedAt.toISOString() : null,
    whys: complaint.whys.map((w) => ({ id: w.id, order: w.order, text: w.text })),
    actions: complaint.actions.map((a) => ({
      id: a.id,
      type: a.type,
      description: a.description,
      owner: a.owner,
      status: a.status,
      dueDate: a.dueDate.toISOString(),
    })),
    audit: complaint.audit.map((e) => ({
      id: e.id,
      at: e.at.toISOString(),
      actor: e.actor,
      action: e.action,
      detail: e.detail,
    })),
  };

  return (
    <>
      <PageHeader
        title={complaint.ref}
        subtitle={`${complaint.customer} · ${complaint.product}`}
        actions={
          <Link
            href="/complaints"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Queue
          </Link>
        }
      />

      <div className="p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <SeverityPill severity={complaint.severity} />
          <StatusPill status={complaint.status} />
          <SlaPill dueAt={complaint.slaDueAt} closedAt={complaint.closedAt} />
          <span className="text-sm text-gray-400">Logged {formatDate(complaint.createdAt)}</span>
        </div>

        <ComplaintDetail complaint={data} />
      </div>
    </>
  );
}
