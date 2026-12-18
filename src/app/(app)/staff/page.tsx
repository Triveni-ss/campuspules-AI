import { ClipboardList, TimerReset, Wrench } from "lucide-react";

import { PageHeading } from "@/components/dashboard/page-heading";
import { PulseStrip } from "@/components/dashboard/pulse-strip";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { IssueCard } from "@/components/issues/issue-card";
import { IssueFilters } from "@/components/issues/issue-filters";
import { ViewTabs } from "@/components/issues/view-tabs";
import {
  getBuildings,
  getIssueCount,
  getIssues,
  getStaffStats,
  type IssueQuery,
} from "@/lib/issues";
import { requireRole } from "@/lib/session";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("MAINTENANCE");
  const params = await searchParams;
  const query: IssueQuery = {
    q: one(params.q),
    status: one(params.status),
    priority: one(params.priority),
    category: one(params.category),
    building: one(params.building),
    view: one(params.view) ?? "all",
  };

  const [stats, issues, count, buildings] = await Promise.all([
    getStaffStats(user.id),
    getIssues(query, user, 100),
    getIssueCount(query, user),
    getBuildings(),
  ]);

  const typedIssues = issues as Awaited<ReturnType<typeof getIssues>>;

  const byStatus = stats.byStatus;
  const openCount = (byStatus.ASSIGNED ?? 0) + (byStatus.IN_PROGRESS ?? 0) + (byStatus.ON_HOLD ?? 0);

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={`${user.departmentName ?? "Maintenance"} workspace`}
        title="Work queue"
        description={`Signed in as ${user.name} (${user.departmentName ?? "Maintenance"}). Only tasks assigned to you appear here — if an issue was assigned to another technician, use that demo account to work it.`}
        aside={
          <Badge tone={stats.overdue > 0 ? "critical" : "info"}>
            {stats.overdue > 0 ? `${stats.overdue} overdue` : "On schedule"}
          </Badge>
        }
      />

      <PulseStrip
        label="Your workload"
        items={[
          { label: "To start", value: stats.assigned, note: "Accepted? Not yet" },
          { label: "In progress", value: stats.inProgress, note: "Work underway" },
          { label: "On hold", value: stats.onHold, note: "Waiting on something" },
          { label: "Resolved", value: stats.resolved, note: "Completed tasks" },
        ]}
      />

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_280px]">
        <section aria-labelledby="tasks" className="min-w-0">
          <SectionHeading
            id="tasks"
            eyebrow="Assigned work"
            title="My tasks"
            description="Sorted by the queue. Open a task to see the report, photos and location."
            aside={
              <span className="rounded-[3px] border border-line bg-paper px-2 py-0.5 font-mono text-[11px] tabular-nums text-ink-soft">
                {count} shown
              </span>
            }
          />

          <div className="mt-4 border border-line bg-paper">
            <ViewTabs
              basePath="/staff"
              current={query.view ?? "all"}
              params={{
                q: query.q,
                status: query.status,
                priority: query.priority,
                category: query.category,
                building: query.building,
              }}
              views={[
                { value: "all", label: "All", count: openCount + (byStatus.RESOLVED ?? 0) },
                { value: "new", label: "To start", count: byStatus.ASSIGNED ?? 0 },
                {
                  value: "active",
                  label: "Active",
                  count: (byStatus.IN_PROGRESS ?? 0) + (byStatus.ON_HOLD ?? 0),
                },
                { value: "done", label: "Resolved", count: byStatus.RESOLVED ?? 0 },
              ]}
            />

            <IssueFilters
              basePath="/staff"
              query={query}
              buildings={buildings}
              hidden={{ view: query.view === "all" ? undefined : query.view }}
            />

            {issues.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No tasks in this view"
                description="New assignments from campus operations will appear here, with the report and location details."
              />
            ) : (
              <div>
                {typedIssues.map((issue: typeof issues[number]) => (
                  <IssueCard key={issue.id} issue={issue} showReporter />
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <div className="border border-line bg-paper p-4">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-forest">
              <Wrench className="h-4 w-4 text-moss" aria-hidden />
              Working a task
            </p>
            <ol className="mt-3 space-y-3">
              {[
                ["Start", "Open the task and accept it so the student sees work has begun."],
                ["Update", "Add a note when you inspect the site or need to pause."],
                ["Resolve", "Describe the fix and attach a completion photo when possible."],
              ].map(([title, text], index) => (
                <li key={title} className="flex gap-2.5">
                  <span className="font-mono text-[10px] font-semibold text-pulse">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-[12px] font-medium text-forest">{title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex items-start gap-2 border-l-2 border-pulse bg-paper px-4 py-3 text-[12px] leading-relaxed text-ink-soft">
            <TimerReset className="mt-0.5 h-4 w-4 shrink-0 text-moss" aria-hidden />
            Overdue tasks have a due date in the past and are still assigned, in progress or on
            hold.
          </div>
        </aside>
      </div>
    </div>
  );
}
