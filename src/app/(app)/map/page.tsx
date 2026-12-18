import { Layers3, MapPinned } from "lucide-react";

import { PageHeading } from "@/components/dashboard/page-heading";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { IssueMap, type MapIssue } from "@/components/issues/issue-map";
import { Badge } from "@/components/ui/badge";
import { getIssues } from "@/lib/issues";
import { requireUser } from "@/lib/session";

const scopeNote = {
  STUDENT: "You see markers for your own reports only.",
  ADMIN: "You see every report in the live queue.",
  MAINTENANCE: "You see markers for tasks currently assigned to you.",
} as const;

export default async function MapPage() {
  const user = await requireUser();
  const issues = await getIssues({}, user, 200);

  const markers: MapIssue[] = issues.map((issue: typeof issues[number]) => ({
    id: issue.id,
    complaintId: issue.complaintId,
    title: issue.title,
    building: issue.building,
    area: issue.area,
    status: issue.status,
    priority: issue.priority,
    category: issue.category,
  }));

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="Spatial workspace"
        title="Campus map"
        description="A schematic view of reported issues by building. Select any marker to inspect the report behind it."
        aside={<Badge tone="info">Live database</Badge>}
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
        <IssueMap issues={markers} />
        <aside className="space-y-6">
          <div>
            <SectionHeading
              eyebrow="Legend"
              title="Reading the map"
              aside={<Layers3 className="h-4 w-4 text-pulse" aria-hidden />}
            />
            <ol className="mt-3">
              {[
                ["01", "Colour", "Orange/red markers are high or critical; forest is standard; moss is resolved."],
                ["02", "Location", "Markers snap to the building recorded on the report, not invented coordinates."],
                ["03", "Detail", "Select a marker for its complaint ID, priority and current status."],
              ].map(([number, label, text]) => (
                <li key={number} className="flex gap-3 border-b border-line py-3">
                  <span className="font-mono text-[10px] text-pulse">{number}</span>
                  <div>
                    <p className="text-[14px] font-semibold text-forest">{label}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <p className="flex items-start gap-2 border-l-2 border-pulse bg-paper/60 px-4 py-3 text-[13px] leading-relaxed text-ink-soft">
            <MapPinned className="mt-0.5 h-4 w-4 shrink-0 text-moss" aria-hidden />
            {scopeNote[user.role]} The map is schematic; exact latitude and longitude are only used
            when an administrator configures them.
          </p>
        </aside>
      </div>
    </div>
  );
}
