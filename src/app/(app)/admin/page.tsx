import { ClipboardList, TriangleAlert } from "lucide-react";

import { PageHeading } from "@/components/dashboard/page-heading";
import { PulseStrip } from "@/components/dashboard/pulse-strip";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { IssueCard } from "@/components/issues/issue-card";
import { IssueFilters } from "@/components/issues/issue-filters";
import { ViewTabs } from "@/components/issues/view-tabs";
import { categoryLabel } from "@/lib/domain";
import {
  getAdminStats,
  getBuildings,
  getDepartments,
  getIssueCount,
  getIssues,
  type IssueQuery,
} from "@/lib/issues";
import { requireRole } from "@/lib/session";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function resolutionLabel(hours: number | null) {
  if (hours === null) return "—";
  if (hours < 24) return `${hours.toFixed(1)} h`;
  return `${(hours / 24).toFixed(1)} d`;
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("ADMIN");
  const params = await searchParams;
  const query: IssueQuery = {
    q: one(params.q),
    status: one(params.status),
    priority: one(params.priority),
    category: one(params.category),
    building: one(params.building),
    department: one(params.department),
    from: one(params.from),
    to: one(params.to),
    view: one(params.view) ?? "all",
  };

  const [stats, issues, count, buildings, departments] = await Promise.all([
    getAdminStats(),
    getIssues(query, user, 100),
    getIssueCount(query, user),
    getBuildings(),
    getDepartments(),
  ]);

  // TypeScript needs help inferring the issues type
  const typedIssues = issues as Awaited<ReturnType<typeof getIssues>>;

  const byStatus = stats.byStatus;
  const categoryRows = Object.entries(stats.byCategory)
    .map(([category, value]) => ({ category, value: value ?? 0 }))
    .sort((a, b) => b.value - a.value);
  const maxCategory = Math.max(1, ...categoryRows.map((row) => row.value));
  const maxBuilding = Math.max(1, ...stats.byBuilding.map((row: { building: string; count: number }) => row.count));

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="Campus operations"
        title="Issue queue"
        description="Review new reports, set the real priority, assign a team, and keep students informed. Every number on this page is read from the live database."
        aside={<Badge tone="warning">{stats.highPriority} high priority open</Badge>}
      />

      <PulseStrip
        label="Operations pulse"
        items={[
          { label: "Open", value: stats.open, note: "Active reports" },
          { label: "High priority", value: stats.highPriority, note: "High or critical" },
          { label: "Resolved this month", value: stats.resolvedThisMonth, note: "Closed with a fix" },
          {
            label: "Avg resolution",
            value: resolutionLabel(stats.avgResolutionHours),
            note: "Across resolved reports",
          },
        ]}
      />

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-labelledby="queue" className="min-w-0">
          <SectionHeading
            id="queue"
            eyebrow="Workflow"
            title="Reports"
            description="Search by title, description, ID or place. Use the views to focus on the next decision."
            aside={
              <span className="rounded-[3px] border border-line bg-paper px-2 py-0.5 font-mono text-[11px] tabular-nums text-ink-soft">
                {count} shown
              </span>
            }
          />

          <div className="mt-4 border border-line bg-paper">
            <ViewTabs
              basePath="/admin"
              current={query.view ?? "all"}
              params={{
                q: query.q,
                status: query.status,
                priority: query.priority,
                category: query.category,
                building: query.building,
                department: query.department,
                from: query.from,
                to: query.to,
              }}
              views={[
                { value: "all", label: "All", count: stats.total },
                { value: "new", label: "New", count: byStatus.REPORTED ?? 0 },
                { value: "review", label: "In review", count: byStatus.UNDER_REVIEW ?? 0 },
                { value: "high", label: "High priority", count: stats.highPriority },
                { value: "approved", label: "To assign", count: byStatus.APPROVED ?? 0 },
                { value: "assigned", label: "Assigned", count: byStatus.ASSIGNED ?? 0 },
                {
                  value: "active",
                  label: "Active work",
                  count: (byStatus.ASSIGNED ?? 0) + (byStatus.IN_PROGRESS ?? 0) + (byStatus.ON_HOLD ?? 0),
                },
                { value: "resolved", label: "Resolved", count: byStatus.RESOLVED ?? 0 },
              ]}
            />

            <IssueFilters
              basePath="/admin"
              query={query}
              buildings={buildings}
              departments={departments}
              showDates
              hidden={{
                view: query.view === "all" ? undefined : query.view,
              }}
            />

            {issues.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No reports match this view"
                description="Try another view, widen the date range, or clear the filters."
              />
            ) : (
              <div>
                {typedIssues.map((issue: typeof issues[number]) => (
                  <IssueCard key={issue.id} issue={issue} showReporter showAssignee />
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <div>
            <SectionHeading eyebrow="Open work" title="By category" />
            <ul className="mt-3 space-y-3">
              {categoryRows.length === 0 ? (
                <li className="text-[12px] text-ink-soft">No active reports right now.</li>
              ) : (
                categoryRows.map((row) => (
                  <li key={row.category}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[12px] font-medium text-forest">
                        {categoryLabel(row.category)}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-moss">{row.value}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-ivory">
                      <div
                        className="h-1.5 rounded-full bg-forest"
                        style={{ width: `${Math.max(6, (row.value / maxCategory) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="border-t border-line pt-5">
            <SectionHeading eyebrow="Locations" title="Busiest buildings" />
            <ul className="mt-3 space-y-3">
              {stats.byBuilding.length === 0 ? (
                <li className="text-[12px] text-ink-soft">No active reports right now.</li>
              ) : (
                stats.byBuilding.map((row: { building: string; count: number }) => (
                  <li key={row.building}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-[12px] font-medium text-forest">{row.building}</span>
                      <span className="font-mono text-[11px] tabular-nums text-moss">{row.count}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-ivory">
                      <div
                        className="h-1.5 rounded-full bg-pulse"
                        style={{ width: `${Math.max(6, (row.count / maxBuilding) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="flex items-start gap-2 border-l-2 border-pulse bg-paper px-4 py-3 text-[12px] leading-relaxed text-ink-soft">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#7a4a19]" aria-hidden />
            High-priority counts include high and critical reports that are not yet resolved or
            rejected.
          </div>
        </aside>
      </div>
    </div>
  );
}
