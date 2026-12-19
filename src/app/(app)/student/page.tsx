import Link from "next/link";
import { ArrowUpRight, Bell, CirclePlus, ClipboardList, MapPinned } from "lucide-react";

import { PageHeading } from "@/components/dashboard/page-heading";
import { PulseStrip } from "@/components/dashboard/pulse-strip";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { EmptyState } from "@/components/ui/empty-state";
import { IssueCard } from "@/components/issues/issue-card";
import { IssueFilters } from "@/components/issues/issue-filters";
import { ViewTabs } from "@/components/issues/view-tabs";
import { getBuildings, getIssueCount, getIssues, getStudentStats, type IssueQuery } from "@/lib/issues";
import { riseDelay } from "@/lib/motion";
import { requireRole } from "@/lib/session";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const quickLinks = [
  { href: "/report", icon: CirclePlus, label: "Report an issue" },
  { href: "/notifications", icon: Bell, label: "Notifications" },
  { href: "/map", icon: MapPinned, label: "Campus map" },
];

export default async function StudentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("STUDENT");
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
    getStudentStats(user.id),
    getIssues(query, user),
    getIssueCount(query, user),
    getBuildings(),
  ]);

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="Student workspace"
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="Everything you have reported, from the first review to the final fix. Every update comes from the live database."
        aside={
          <Link
            href="/report"
            className="inline-flex h-11 items-center gap-2 rounded-[14px] bg-forest px-4 text-sm font-medium text-paper transition-colors duration-150 hover:bg-forest/90"
          >
            <CirclePlus className="h-4 w-4" aria-hidden />
            New report
          </Link>
        }
      />

      <PulseStrip
        label="Your reports"
        items={[
          { label: "Active", value: stats.open, note: "Being reviewed or fixed" },
          { label: "Awaiting review", value: stats.awaitingReview, note: "Not triaged yet" },
          { label: "Resolved", value: stats.resolved, note: "Closed with a fix" },
          { label: "Total filed", value: stats.total, note: "All time" },
        ]}
      />

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line py-2">
        {quickLinks.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className="group inline-flex min-h-10 items-center gap-2 text-[12px] font-medium text-ink-soft transition-colors duration-150 hover:text-forest"
          >
            <Icon className="h-3.5 w-3.5 text-moss" aria-hidden />
            {label}
            <ArrowUpRight
              className="h-3 w-3 text-moss transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        ))}
      </div>

      <section aria-labelledby="my-reports">
        <SectionHeading
          id="my-reports"
          eyebrow="Tracking"
          title="My reports"
          description="Search your reports, filter by status or place, and open one to see the full timeline."
          aside={
            <span className="rounded-[12px] border border-line bg-paper px-2 py-0.5 font-mono text-[11px] tabular-nums text-ink-soft">
              {count} {count === 1 ? "report" : "reports"}
            </span>
          }
        />

        <div className="mt-4 border border-line bg-paper">
          <ViewTabs
            basePath="/student"
            current={query.view ?? "all"}
            params={{ q: query.q, status: query.status, priority: query.priority, category: query.category, building: query.building }}
            views={[
              { value: "all", label: "All", count: stats.total },
              { value: "open", label: "Open", count: stats.open },
              { value: "resolved", label: "Resolved", count: stats.resolved },
            ]}
          />
          <IssueFilters
            basePath="/student"
            query={query}
            buildings={buildings}
            hidden={{ view: query.view === "all" ? undefined : query.view }}
          />

          {issues.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={stats.total === 0 ? "No reports yet" : "No reports match these filters"}
              description={
                stats.total === 0
                  ? "When something on campus is broken or unsafe, report it and track the fix here."
                  : "Try a different search term, or clear the filters to see all your reports."
              }
            />
          ) : (
            <div>
              {issues.map((issue, index) => (
                <div key={issue.id} className="cp-rise" style={riseDelay(index)}>
                  <IssueCard issue={issue} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
