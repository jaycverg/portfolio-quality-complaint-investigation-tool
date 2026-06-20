import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SeverityPill, StatusPill, SlaPill } from "@/components/complaint/pills";
import { isSlaBreached, resolutionDays, type ComplaintStatus } from "@/lib/complaint";
import { formatDate } from "@/lib/utils";
import {
  FolderOpen,
  AlarmClockOff,
  CheckCircle2,
  Timer,
  ArrowRight,
  Inbox,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const complaints = await prisma.complaint.findMany({
    orderBy: { createdAt: "desc" },
  });

  const open = complaints.filter((c) => c.status !== "CLOSED");
  const breached = open.filter((c) => isSlaBreached(c.slaDueAt, new Date(), c.closedAt));

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const closedThisMonth = complaints.filter(
    (c) => c.closedAt && c.closedAt >= startOfMonth
  );

  const closedAll = complaints.filter((c) => c.closedAt);
  const avgResolution =
    closedAll.length === 0
      ? 0
      : Math.round(
          closedAll.reduce((sum, c) => sum + resolutionDays(c.createdAt, c.closedAt!), 0) /
            closedAll.length
        );

  // Attention queue: open + SLA breached or due-soon, severity-weighted.
  const attention = [...open]
    .sort((a, b) => a.slaDueAt.getTime() - b.slaDueAt.getTime())
    .slice(0, 6);

  return (
    <>
      <PageHeader
        title="Quality Dashboard"
        subtitle="Open complaints, SLA health, and CAPA throughput at a glance."
        actions={
          <Link
            href="/complaints"
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700 transition-colors"
          >
            View all complaints
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className="p-4 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Open complaints"
            value={open.length}
            icon={FolderOpen}
            hint="Not yet closed"
          />
          <StatCard
            label="Breached SLA"
            value={breached.length}
            icon={AlarmClockOff}
            tone={breached.length > 0 ? "danger" : "success"}
            hint="Open & past due"
          />
          <StatCard
            label="Closed this month"
            value={closedThisMonth.length}
            icon={CheckCircle2}
            tone="success"
            hint="Resolved & verified"
          />
          <StatCard
            label="Avg resolution"
            value={`${avgResolution}d`}
            icon={Timer}
            hint="Across all closed"
          />
        </div>

        <Card>
          <CardHeader
            title="Needs attention"
            subtitle="Open complaints sorted by SLA due date"
            icon={AlarmClockOff}
            action={
              <Link
                href="/complaints"
                className="text-sm font-medium text-rose-600 hover:text-rose-700"
              >
                All →
              </Link>
            }
          />
          {attention.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="Nothing open"
              message="Every complaint is closed. Nice work."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-gray-400 border-b border-gray-100">
                    <th className="px-5 py-3 font-medium">Ref</th>
                    <th className="px-5 py-3 font-medium">Customer / Product</th>
                    <th className="px-5 py-3 font-medium">Severity</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">SLA</th>
                    <th className="px-5 py-3 font-medium">Logged</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {attention.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50/60">
                      <td className="px-5 py-3 font-mono text-xs text-gray-500">{c.ref}</td>
                      <td className="px-5 py-3">
                        <div className="font-medium text-gray-900">{c.customer}</div>
                        <div className="text-xs text-gray-500">{c.product}</div>
                      </td>
                      <td className="px-5 py-3">
                        <SeverityPill severity={c.severity} />
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill status={c.status as ComplaintStatus} />
                      </td>
                      <td className="px-5 py-3">
                        <SlaPill dueAt={c.slaDueAt} closedAt={c.closedAt} />
                      </td>
                      <td className="px-5 py-3 text-gray-500">{formatDate(c.createdAt)}</td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/complaints/${c.id}`}
                          className="text-rose-600 hover:text-rose-700 font-medium whitespace-nowrap"
                        >
                          Open →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
