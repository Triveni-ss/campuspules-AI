import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  MapPin,
  ScanSearch,
  ShieldAlert,
  UserRound,
  Wrench,
  XCircle,
} from "lucide-react";

import { PageHeading } from "@/components/dashboard/page-heading";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { AdminIssueActions } from "@/components/issues/admin-actions";
import { IssueGallery } from "@/components/issues/issue-gallery";
import { IssueTimeline } from "@/components/issues/issue-timeline";
import { StaffIssueActions } from "@/components/issues/staff-actions";
import { StatusStepper } from "@/components/issues/status-stepper";
import { Badge, priorityTone, statusTone } from "@/components/ui/badge";
import { STATUS_META, categoryLabel, priorityLabel, statusLabel, type IssueStatus } from "@/lib/domain";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  getDepartments,
  getIssueForUser,
  getMaintenanceStaff,
} from "@/lib/issues";
import { requireUser } from "@/lib/session";

function MetaRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof MapPin;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3 border-b border-line py-3 last:border-b-0">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-moss" aria-hidden />
      <div className="min-w-0">
        <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-moss">
          {label}
        </dt>
        <dd className="mt-0.5 text-[13px] leading-relaxed text-forest">{value}</dd>
      </div>
    </div>
  );
}

export default async function IssueDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const search = await searchParams;
  const issue = await getIssueForUser(id, user);
  if (!issue) notFound();

  const [departments, staff] =
    user.role === "ADMIN" ? await Promise.all([getDepartments(), getMaintenanceStaff()]) : [[], []];

  const place = [issue.building, issue.area, issue.floor ? `${issue.floor} floor` : null, issue.room ? `Room ${issue.room}` : null]
    .filter(Boolean)
    .join(" · ");
  const assignment = issue.assignments[0];
  const created = search.created === "1";
  const closed = issue.status === "RESOLVED" || issue.status === "REJECTED";

  return (
    <div className="space-y-6">
      {created ? (
        <div
          role="status"
          className="flex items-start gap-3 border border-forest/30 bg-sage/40 px-4 py-3"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
          <div>
            <p className="text-[13px] font-semibold text-forest">Report submitted</p>
            <p className="mt-0.5 text-[12px] text-ink-soft">
              {issue.complaintId} is in the review queue. You will get a notification when campus
              operations reviews it.
            </p>
          </div>
        </div>
      ) : null}

      <PageHeading
        eyebrow={issue.complaintId}
        title={issue.title}
        description={`Reported ${formatDate(issue.createdAt)} by ${issue.reportedBy.name} · ${place}`}
        aside={
          <div className="flex flex-wrap gap-2">
            <Badge tone={statusTone(issue.status)}>{statusLabel(issue.status)}</Badge>
            <Badge tone={priorityTone(issue.priority)}>{priorityLabel(issue.priority)}</Badge>
            <Badge tone="neutral">{categoryLabel(issue.category)}</Badge>
          </div>
        }
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="progress" className="border border-line bg-paper p-4 sm:p-5">
            <SectionHeading id="progress" eyebrow="Progress" title={STATUS_META[issue.status as IssueStatus].label} description={STATUS_META[issue.status as IssueStatus].description} />
            <div className="mt-5">
              <StatusStepper status={issue.status} />
            </div>
          </section>

          {issue.status === "RESOLVED" && issue.resolutionNote ? (
            <section className="border-l-2 border-forest bg-sage/30 px-4 py-3" aria-label="Resolution">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-forest">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                Resolution
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{issue.resolutionNote}</p>
              {issue.resolvedAt ? (
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-moss">
                  Closed {formatDateTime(issue.resolvedAt)}
                </p>
              ) : null}
            </section>
          ) : null}

          {issue.status === "REJECTED" && issue.rejectionReason ? (
            <section className="border-l-2 border-alert bg-alert/10 px-4 py-3" aria-label="Rejection reason">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-[#963a33]">
                <XCircle className="h-4 w-4" aria-hidden />
                Rejection reason
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{issue.rejectionReason}</p>
            </section>
          ) : null}

          <section aria-labelledby="details">
            <SectionHeading id="details" eyebrow="Report" title="What was reported" />
            <p className="mt-4 whitespace-pre-line text-[14px] leading-relaxed text-ink-soft">
              {issue.description}
            </p>
            <div className="mt-5">
              <IssueGallery issueId={issue.id} images={issue.images} />
            </div>
          </section>

          <section aria-labelledby="location">
            <SectionHeading id="location" eyebrow="Place" title="Location" />
            <dl className="mt-3 border-y border-line">
              <MetaRow icon={MapPin} label="Building" value={issue.building} />
              {issue.area ? <MetaRow icon={Building2} label="Area" value={issue.area} /> : null}
              {issue.floor || issue.room ? (
                <MetaRow
                  icon={MapPin}
                  label="Floor / room"
                  value={[issue.floor ? `${issue.floor} floor` : null, issue.room ? `Room ${issue.room}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                />
              ) : null}
              {issue.landmark ? <MetaRow icon={MapPin} label="Landmark" value={issue.landmark} /> : null}
            </dl>
          </section>

          <section aria-labelledby="triage">
            <SectionHeading
              id="triage"
              eyebrow="First pass"
              title="Automated triage"
              description={
                issue.aiMode === "rules"
                  ? "Rule-based fallback — no AI provider is configured in this environment. An administrator sets the final priority."
                  : "Automated analysis recorded with the report. An administrator sets the final priority."
              }
              aside={<Badge tone="neutral">{issue.aiMode === "rules" ? "Rules" : "Automated"}</Badge>}
            />
            <div className="mt-4 grid gap-4 border border-line bg-paper p-4 sm:grid-cols-2">
              <div>
                <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-moss">
                  Suggested category
                </p>
                <p className="mt-1 text-[13px] text-forest">
                  {issue.aiCategory ? categoryLabel(issue.aiCategory) : "Not recorded"}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-moss">
                  Suggested priority
                </p>
                <p className="mt-1 text-[13px] text-forest">
                  {issue.aiPriority ? priorityLabel(issue.aiPriority) : "Not recorded"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-moss">
                  Why
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
                  {issue.aiReason ?? "No automated reason was stored for this report."}
                </p>
              </div>
              {issue.aiDescription ? (
                <div className="sm:col-span-2">
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-moss">
                    Summary
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">{issue.aiDescription}</p>
                </div>
              ) : null}
              {issue.suggestedDepartment ? (
                <div className="sm:col-span-2">
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-moss">
                    Suggested department
                  </p>
                  <p className="mt-1 text-[12px] text-forest">{issue.suggestedDepartment}</p>
                </div>
              ) : null}
              {issue.safetyNote ? (
                <div className="flex items-start gap-2 border-l-2 border-alert bg-alert/10 px-3 py-2 sm:col-span-2">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#963a33]" aria-hidden />
                  <p className="text-[12px] leading-relaxed text-[#963a33]">{issue.safetyNote}</p>
                </div>
              ) : null}
            </div>
          </section>

          <section aria-labelledby="timeline">
            <SectionHeading
              id="timeline"
              eyebrow="History"
              title="Updates"
              description={
                user.role === "ADMIN"
                  ? "Every transition and internal note, oldest first."
                  : "Every public update on this report, oldest first."
              }
              aside={<Badge tone="neutral">{issue.updates.length} entries</Badge>}
            />
            <div className="mt-4">
              <IssueTimeline updates={issue.updates} />
            </div>
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          {user.role === "ADMIN" ? (
            <section className="border border-line bg-paper" aria-label="Administrator actions">
              <div className="border-b border-line px-4 py-3">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-forest">
                  <ClipboardList className="h-4 w-4 text-moss" aria-hidden />
                  Operations actions
                </p>
              </div>
              <AdminIssueActions
                issueId={issue.id}
                status={issue.status}
                category={issue.category}
                priority={issue.priority}
                departmentId={issue.departmentId}
                departments={departments}
                staff={staff}
              />
            </section>
          ) : null}

          {user.role === "MAINTENANCE" ? (
            <section className="border border-line bg-paper" aria-label="Task actions">
              <div className="border-b border-line px-4 py-3">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-forest">
                  <Wrench className="h-4 w-4 text-moss" aria-hidden />
                  Task actions
                </p>
              </div>
              <StaffIssueActions
                issueId={issue.id}
                status={issue.status}
                dueDate={assignment?.dueDate?.toISOString() ?? null}
              />
            </section>
          ) : null}

          {user.role === "STUDENT" ? (
            <section className="border border-line bg-paper" aria-label="Tracking summary">
              <div className="border-b border-line px-4 py-3">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-forest">
                  <ScanSearch className="h-4 w-4 text-moss" aria-hidden />
                  What happens now
                </p>
              </div>
              <div className="space-y-3 p-4">
                <p className="text-[12px] leading-relaxed text-ink-soft">
                  {STATUS_META[issue.status as IssueStatus].description}
                </p>
                {issue.department ? (
                  <p className="flex items-center gap-2 text-[12px] text-forest">
                    <Building2 className="h-3.5 w-3.5 text-moss" aria-hidden />
                    {issue.department.name}
                  </p>
                ) : null}
                {issue.assignedTo ? (
                  <p className="flex items-center gap-2 text-[12px] text-forest">
                    <UserRound className="h-3.5 w-3.5 text-moss" aria-hidden />
                    Assigned to {issue.assignedTo.name}
                  </p>
                ) : (
                  <p className="text-[12px] text-ink-soft">No maintenance team assigned yet.</p>
                )}
                <Link
                  href="/notifications"
                  className="inline-flex min-h-10 items-center text-[12px] font-medium text-forest underline decoration-line underline-offset-4 hover:decoration-forest"
                >
                  View notifications
                </Link>
              </div>
            </section>
          ) : null}

          <section className="border border-line bg-paper" aria-label="Report metadata">
            <div className="border-b border-line px-4 py-3">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-moss">
                Report details
              </p>
            </div>
            <dl className="px-4 py-1">
              <MetaRow icon={ClipboardList} label="Complaint ID" value={issue.complaintId} />
              <MetaRow icon={CalendarClock} label="Reported" value={formatDateTime(issue.createdAt)} />
              <MetaRow icon={UserRound} label="Reported by" value={issue.reportedBy.name} />
              {user.role === "ADMIN" ? (
                <MetaRow icon={UserRound} label="Student email" value={issue.reportedBy.email} />
              ) : null}
              <MetaRow icon={Building2} label="Category" value={categoryLabel(issue.category)} />
              <MetaRow icon={ScanSearch} label="Priority" value={priorityLabel(issue.priority)} />
              <MetaRow
                icon={Building2}
                label="Department"
                value={issue.department?.name ?? "Not assigned"}
              />
              <MetaRow
                icon={Wrench}
                label="Assigned to"
                value={issue.assignedTo?.name ?? "Not assigned"}
              />
              {assignment?.dueDate ? (
                <MetaRow
                  icon={CalendarClock}
                  label="Due"
                  value={formatDate(assignment.dueDate)}
                />
              ) : null}
              {!closed && assignment?.workNotes ? (
                <MetaRow icon={Wrench} label="Latest work note" value={assignment.workNotes} />
              ) : null}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
