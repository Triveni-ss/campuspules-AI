"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import type { IssueCategory, IssueStatus, Priority, Role } from "@/lib/domain";

import { analyzeIssue } from "@/lib/ai/analyze-issue";
import {
  ADMIN_TRANSITIONS,
  ISSUE_CATEGORIES,
  PRIORITIES,
  STAFF_TRANSITIONS,
} from "@/lib/domain";
import { notify } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { getSession, type SessionUser } from "@/lib/session";
import {
  MAX_COMPLETION_IMAGES,
  MAX_REPORT_IMAGES,
  prepareImages,
  removeIssueUploads,
  removeStoredImages,
  storeImages,
  UploadError,
} from "@/lib/uploads";

export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
};

async function actor(roles?: Role[]): Promise<{ user: SessionUser } | { error: string }> {
  const user = await getSession();
  if (!user) return { error: "Your session expired. Sign in again." };
  if (roles && !roles.includes(user.role)) return { error: "You are not allowed to do that." };
  return { user };
}

function fail(error: string): ActionState {
  return { error };
}

function fieldErrors(error: z.ZodError): ActionState {
  const flat = z.flattenError(error) as { fieldErrors: Record<string, string[] | undefined> };
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(flat.fieldErrors)) {
    if (messages?.[0]) result[key] = messages[0];
  }
  return { error: "Check the highlighted fields.", fieldErrors: result };
}

function filesFrom(formData: FormData, name: string) {
  return formData.getAll(name).filter((value): value is File => value instanceof File);
}

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function complaintPrefix(date = new Date()) {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `CP-${yy}${mm}`;
}

async function nextComplaintId(tx: Prisma.TransactionClient) {
  const prefix = complaintPrefix();
  const rows = await tx.issue.findMany({
    where: { complaintId: { startsWith: `${prefix}-` } },
    select: { complaintId: true },
  });
  const highest = rows.reduce((max: number, row: { complaintId: string }) => {
    const value = Number(row.complaintId.slice(prefix.length + 1));
    return Number.isFinite(value) ? Math.max(max, value) : max;
  }, 0);
  return `${prefix}-${String(highest + 1).padStart(3, "0")}`;
}

function revalidateIssue(issueId: string) {
  revalidatePath("/student");
  revalidatePath("/admin");
  revalidatePath("/staff");
  revalidatePath("/dashboard");
  revalidatePath("/notifications");
  revalidatePath(`/issues/${issueId}`);
}

function parseDueDate(value: string) {
  if (!value) return null;
  const date = new Date(`${value}T17:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

const createSchema = z.object({
  title: z.string().trim().min(5, "Add a short title of at least 5 characters.").max(120, "Keep the title under 120 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Describe the problem in at least 20 characters.")
    .max(2000, "Keep the description under 2000 characters."),
  category: z.enum(ISSUE_CATEGORIES as [IssueCategory, ...IssueCategory[]]),
  building: z.string().trim().min(1, "Choose or enter a building.").max(120),
  area: z.string().trim().max(120).optional().or(z.literal("")),
  floor: z.string().trim().max(40).optional().or(z.literal("")),
  room: z.string().trim().max(40).optional().or(z.literal("")),
  landmark: z.string().trim().max(160).optional().or(z.literal("")),
});

export async function createIssueAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await actor(["STUDENT", "ADMIN"]);
  if ("error" in auth) return fail(auth.error);
  const { user } = auth;

  const parsed = createSchema.safeParse({
    title: text(formData, "title"),
    description: text(formData, "description"),
    category: text(formData, "category"),
    building: text(formData, "building"),
    area: text(formData, "area"),
    floor: text(formData, "floor"),
    room: text(formData, "room"),
    landmark: text(formData, "landmark"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;

  let prepared;
  try {
    prepared = await prepareImages(filesFrom(formData, "photos"), MAX_REPORT_IMAGES);
  } catch (error) {
    return fail(error instanceof UploadError ? error.message : "The photos could not be read.");
  }

  const analysis = await analyzeIssue({
    title: input.title,
    description: input.description,
    category: input.category,
  });

  let created;
  try {
    created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const complaintId = await nextComplaintId(tx);
      const issue = await tx.issue.create({
        data: {
          complaintId,
          title: input.title,
          description: input.description,
          category: input.category,
          status: "REPORTED",
          priority: analysis.priority,
          aiDescription: analysis.summary,
          aiCategory: analysis.category,
          aiPriority: analysis.priority,
          aiReason: analysis.reason,
          aiMode: analysis.mode,
          safetyNote: analysis.safetyNote,
          suggestedDepartment: analysis.department,
          building: input.building,
          area: input.area || null,
          floor: input.floor || null,
          room: input.room || null,
          landmark: input.landmark || null,
          reportedById: user.id,
        },
      });

      await tx.issueUpdate.create({
        data: {
          issueId: issue.id,
          fromStatus: null,
          status: "REPORTED",
          note: prepared.length > 0 ? "Report submitted with photo evidence." : "Report submitted.",
          actorId: user.id,
        },
      });

      const admins = await tx.user.findMany({
        where: { role: "ADMIN", isActive: true },
        select: { id: true },
      });

      const link = `/issues/${issue.id}`;
      await notify(tx, [user.id], {
        type: "ISSUE_REPORTED",
        title: `Report received: ${complaintId}`,
        body: `${input.title} is now in the review queue.`,
        link,
      });
      await notify(
        tx,
        admins.map((admin) => admin.id),
        {
          type: "ISSUE_REPORTED",
          title:
            analysis.priority === "HIGH" || analysis.priority === "CRITICAL"
              ? `High-priority report: ${input.title}`
              : `New report: ${input.title}`,
          body: `${complaintId} · ${input.building}${input.area ? `, ${input.area}` : ""}`,
          link,
        },
      );

      return issue;
    });
  } catch (error) {
    console.error("createIssueAction failed", error);
    return fail("The report could not be saved. Please try again.");
  }

  if (prepared.length > 0) {
    try {
      const stored = await storeImages(created.id, prepared);
      await prisma.issueImage.createMany({
        data: stored.map((image) => ({
          issueId: created.id,
          kind: "REPORT" as const,
          url: image.storageKey,
          mimeType: image.mimeType,
          size: image.size,
          uploadedById: user.id,
        })),
      });
    } catch (error) {
      console.error("createIssueAction image save failed", error);
      await prisma.issue.delete({ where: { id: created.id } }).catch(() => undefined);
      await removeIssueUploads(created.id);
      await prisma.notification
        .deleteMany({ where: { link: `/issues/${created.id}` } })
        .catch(() => undefined);
      return fail("The report could not save its photos. Please try again.");
    }
  }

  revalidateIssue(created.id);
  redirect(`/issues/${created.id}?created=1`);
}

const decisionSchema = z.object({
  issueId: z.string().min(1),
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(600).optional().or(z.literal("")),
});

export async function decideIssueAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await actor(["ADMIN"]);
  if ("error" in auth) return fail(auth.error);
  const { user } = auth;

  const parsed = decisionSchema.safeParse({
    issueId: text(formData, "issueId"),
    decision: text(formData, "decision"),
    reason: text(formData, "reason"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);

  const target: IssueStatus = parsed.data.decision === "approve" ? "APPROVED" : "REJECTED";
  const reason = parsed.data.reason ?? "";
  if (target === "REJECTED" && reason.length < 10) {
    return { error: "Give a short reason for rejecting this report.", fieldErrors: { reason: "At least 10 characters." } };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const issue = await tx.issue.findUnique({
        where: { id: parsed.data.issueId },
        select: { id: true, status: true, complaintId: true, title: true, reportedById: true },
      });
      if (!issue) throw new Error("NOT_FOUND");
      if (!ADMIN_TRANSITIONS[issue.status]?.includes(target)) {
        throw new Error("INVALID_TRANSITION");
      }

      await tx.issue.update({
        where: { id: issue.id },
        data: {
          status: target,
          ...(target === "REJECTED"
            ? { rejectionReason: reason, resolvedAt: new Date() }
            : { rejectionReason: null }),
        },
      });

      await tx.issueUpdate.create({
        data: {
          issueId: issue.id,
          fromStatus: issue.status,
          status: target,
          note:
            target === "APPROVED"
              ? reason || "Report verified and approved for maintenance."
              : reason,
          actorId: user.id,
        },
      });

      await notify(tx, [issue.reportedById], {
        type: target === "APPROVED" ? "ISSUE_APPROVED" : "ISSUE_REJECTED",
        title:
          target === "APPROVED"
            ? `Approved: ${issue.complaintId}`
            : `Report closed: ${issue.complaintId}`,
        body:
          target === "APPROVED"
            ? `${issue.title} is approved and waiting for a team assignment.`
            : reason,
        link: `/issues/${issue.id}`,
      });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "NOT_FOUND") return fail("That report no longer exists.");
    if (message === "INVALID_TRANSITION") return fail("This report has already moved past review.");
    console.error("decideIssueAction failed", error);
    return fail("The decision could not be saved. Please try again.");
  }

  revalidateIssue(parsed.data.issueId);
  return { success: target === "APPROVED" ? "Report approved." : "Report rejected." };
}

export async function reviewIssueAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await actor(["ADMIN"]);
  if ("error" in auth) return fail(auth.error);
  const { user } = auth;

  const issueId = text(formData, "issueId");
  const note = text(formData, "note");
  if (!issueId) return fail("Missing report.");

  try {
    await prisma.$transaction(async (tx) => {
      const issue = await tx.issue.findUnique({
        where: { id: issueId },
        select: { id: true, status: true },
      });
      if (!issue) throw new Error("NOT_FOUND");
      if (!ADMIN_TRANSITIONS[issue.status]?.includes("UNDER_REVIEW")) {
        throw new Error("INVALID_TRANSITION");
      }
      await tx.issue.update({ where: { id: issue.id }, data: { status: "UNDER_REVIEW" } });
      await tx.issueUpdate.create({
        data: {
          issueId: issue.id,
          fromStatus: issue.status,
          status: "UNDER_REVIEW",
          note: note || "Moved to review by campus operations.",
          actorId: user.id,
        },
      });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "INVALID_TRANSITION") return fail("This report is not waiting for review.");
    console.error("reviewIssueAction failed", error);
    return fail("The review status could not be saved.");
  }

  revalidateIssue(issueId);
  return { success: "Moved to review." };
}

const fieldsSchema = z.object({
  issueId: z.string().min(1),
  category: z.enum(ISSUE_CATEGORIES as [IssueCategory, ...IssueCategory[]]),
  priority: z.enum(PRIORITIES as [Priority, ...Priority[]]),
  departmentId: z.string().trim().optional().or(z.literal("")),
  note: z.string().trim().max(600).optional().or(z.literal("")),
});

export async function updateIssueFieldsAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await actor(["ADMIN"]);
  if ("error" in auth) return fail(auth.error);
  const { user } = auth;

  const parsed = fieldsSchema.safeParse({
    issueId: text(formData, "issueId"),
    category: text(formData, "category"),
    priority: text(formData, "priority"),
    departmentId: text(formData, "departmentId"),
    note: text(formData, "note"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      const issue = await tx.issue.findUnique({
        where: { id: input.issueId },
        select: { id: true, status: true, category: true, priority: true, departmentId: true },
      });
      if (!issue) throw new Error("NOT_FOUND");
      if (issue.status === "RESOLVED" || issue.status === "REJECTED") {
        throw new Error("CLOSED");
      }
      if (input.departmentId) {
        const department = await tx.department.findUnique({ where: { id: input.departmentId } });
        if (!department) throw new Error("BAD_DEPARTMENT");
      }

      await tx.issue.update({
        where: { id: issue.id },
        data: {
          category: input.category,
          priority: input.priority,
          departmentId: input.departmentId || null,
        },
      });

      const changes: string[] = [];
      if (issue.category !== input.category) changes.push(`category → ${input.category}`);
      if (issue.priority !== input.priority) changes.push(`priority → ${input.priority}`);
      if ((issue.departmentId ?? "") !== input.departmentId) changes.push("department updated");

      await tx.issueUpdate.create({
        data: {
          issueId: issue.id,
          fromStatus: issue.status,
          status: issue.status,
          note:
            input.note ||
            (changes.length > 0
              ? `Triage updated: ${changes.join(", ")}.`
              : "Triage details reviewed."),
          isInternal: true,
          actorId: user.id,
        },
      });

      await tx.adminAuditLog.create({
        data: {
          actorId: user.id,
          action: "ISSUE_TRIAGE_UPDATED",
          entityType: "Issue",
          entityId: issue.id,
          meta: { category: input.category, priority: input.priority, departmentId: input.departmentId },
        },
      });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "NOT_FOUND") return fail("That report no longer exists.");
    if (message === "CLOSED") return fail("Resolved or rejected reports cannot be edited.");
    if (message === "BAD_DEPARTMENT") return fail("Choose a valid department.");
    console.error("updateIssueFieldsAction failed", error);
    return fail("The triage details could not be saved.");
  }

  revalidateIssue(input.issueId);
  return { success: "Triage details saved." };
}

const assignSchema = z.object({
  issueId: z.string().min(1),
  departmentId: z.string().min(1, "Choose a department."),
  staffId: z.string().min(1, "Choose a staff member."),
  dueDate: z.string().trim().optional().or(z.literal("")),
  note: z.string().trim().max(600).optional().or(z.literal("")),
});

export async function assignIssueAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await actor(["ADMIN"]);
  if ("error" in auth) return fail(auth.error);
  const { user } = auth;

  const parsed = assignSchema.safeParse({
    issueId: text(formData, "issueId"),
    departmentId: text(formData, "departmentId"),
    staffId: text(formData, "staffId"),
    dueDate: text(formData, "dueDate"),
    note: text(formData, "note"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;

  const dueDateValue = input.dueDate ?? "";
  const note = input.note ?? "";
  const dueDate = parseDueDate(dueDateValue);
  if (dueDateValue && !dueDate) return fail("Choose a valid due date.");

  try {
    await prisma.$transaction(async (tx) => {
      const issue = await tx.issue.findUnique({
        where: { id: input.issueId },
        select: {
          id: true,
          status: true,
          complaintId: true,
          title: true,
          reportedById: true,
        },
      });
      if (!issue) throw new Error("NOT_FOUND");
      if (!ADMIN_TRANSITIONS[issue.status]?.includes("ASSIGNED") && issue.status !== "APPROVED") {
        throw new Error("INVALID_TRANSITION");
      }

      const [department, staff] = await Promise.all([
        tx.department.findUnique({ where: { id: input.departmentId } }),
        tx.user.findUnique({
          where: { id: input.staffId },
          select: { id: true, name: true, role: true, isActive: true, departmentId: true },
        }),
      ]);
      if (!department) throw new Error("BAD_DEPARTMENT");
      if (!staff || staff.role !== "MAINTENANCE" || !staff.isActive) {
        throw new Error("BAD_STAFF");
      }
      if (staff.departmentId !== department.id) {
        throw new Error("STAFF_DEPARTMENT");
      }

      await tx.issue.update({
        where: { id: issue.id },
        data: {
          status: "ASSIGNED",
          departmentId: department.id,
          assignedToId: staff.id,
        },
      });

      await tx.maintenanceAssignment.create({
        data: {
          issueId: issue.id,
          staffId: staff.id,
          assignedById: user.id,
          dueDate,
          status: "ASSIGNED",
        },
      });

      await tx.issueUpdate.create({
        data: {
          issueId: issue.id,
          fromStatus: issue.status,
          status: "ASSIGNED",
          note:
            note ||
            `Assigned to ${staff.name}, ${department.name}${dueDate ? ` · due ${dueDate.toLocaleDateString("en-IN")}` : ""}.`,
          actorId: user.id,
        },
      });

      await notify(tx, [staff.id], {
        type: "ISSUE_ASSIGNED",
        title: `Assigned: ${issue.complaintId}`,
        body: `${issue.title} · ${department.name}${dueDate ? ` · due ${dueDate.toLocaleDateString("en-IN")}` : ""}`,
        link: `/issues/${issue.id}`,
      });
      await notify(tx, [issue.reportedById], {
        type: "ISSUE_STATUS",
        title: `Assigned: ${issue.complaintId}`,
        body: `${staff.name} from ${department.name} will handle this report.`,
        link: `/issues/${issue.id}`,
      });

      await tx.adminAuditLog.create({
        data: {
          actorId: user.id,
          action: "ISSUE_ASSIGNED",
          entityType: "Issue",
          entityId: issue.id,
          meta: { staffId: staff.id, departmentId: department.id, dueDate: dueDate?.toISOString() ?? null },
        },
      });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "NOT_FOUND") return fail("That report no longer exists.");
    if (message === "INVALID_TRANSITION") return fail("Approve the report before assigning it.");
    if (message === "BAD_DEPARTMENT") return fail("Choose a valid department.");
    if (message === "BAD_STAFF") return fail("Choose an active maintenance staff member.");
    if (message === "STAFF_DEPARTMENT") return fail("That staff member belongs to a different department.");
    console.error("assignIssueAction failed", error);
    return fail("The assignment could not be saved.");
  }

  revalidateIssue(input.issueId);
  return { success: "Issue assigned." };
}

export async function addInternalNoteAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await actor(["ADMIN"]);
  if ("error" in auth) return fail(auth.error);
  const { user } = auth;

  const issueId = text(formData, "issueId");
  const note = text(formData, "note");
  if (!issueId) return fail("Missing report.");
  if (note.length < 2) return { error: "Write a short note first.", fieldErrors: { note: "At least 2 characters." } };

  const issue = await prisma.issue.findUnique({ where: { id: issueId }, select: { id: true } });
  if (!issue) return fail("That report no longer exists.");

  await prisma.issueUpdate.create({
    data: {
      issueId,
      fromStatus: null,
      status: null,
      note,
      isInternal: true,
      actorId: user.id,
    },
  });

  revalidateIssue(issueId);
  return { success: "Internal note added." };
}

const staffSchema = z.object({
  issueId: z.string().min(1),
  action: z.enum(["start", "hold", "resume", "resolve"]),
  note: z.string().trim().max(1200).optional().or(z.literal("")),
});

export async function staffIssueAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await actor(["MAINTENANCE"]);
  if ("error" in auth) return fail(auth.error);
  const { user } = auth;

  const parsed = staffSchema.safeParse({
    issueId: text(formData, "issueId"),
    action: text(formData, "action"),
    note: text(formData, "note"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;
  const note = input.note ?? "";

  if ((input.action === "hold" || input.action === "resolve") && note.length < 10) {
    return {
      error:
        input.action === "hold"
          ? "Explain why the work is on hold."
          : "Describe the fix before resolving.",
      fieldErrors: { note: "At least 10 characters." },
    };
  }

  const target: IssueStatus =
    input.action === "start" || input.action === "resume"
      ? "IN_PROGRESS"
      : input.action === "hold"
        ? "ON_HOLD"
        : "RESOLVED";

  let completionImages;
  try {
    completionImages =
      input.action === "resolve"
        ? await prepareImages(filesFrom(formData, "photos"), MAX_COMPLETION_IMAGES)
        : [];
  } catch (error) {
    return fail(error instanceof UploadError ? error.message : "The photos could not be read.");
  }

  const issue = await prisma.issue.findUnique({
    where: { id: input.issueId },
    select: {
      id: true,
      status: true,
      complaintId: true,
      title: true,
      reportedById: true,
      assignedToId: true,
      assignments: {
        select: { id: true, status: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!issue || issue.assignedToId !== user.id) {
    return fail("This task is not assigned to you.");
  }
  if (!STAFF_TRANSITIONS[issue.status]?.includes(target)) {
    return fail("That action is not valid for this task's current status.");
  }

  let stored: Awaited<ReturnType<typeof storeImages>> = [];
  if (completionImages.length > 0) {
    try {
      stored = await storeImages(issue.id, completionImages);
    } catch (error) {
      console.error("staffIssueAction image save failed", error);
      return fail("The completion photos could not be saved. Please try again.");
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.issue.update({
        where: { id: issue.id },
        data: {
          status: target,
          ...(target === "RESOLVED"
            ? { resolvedAt: new Date(), resolutionNote: note }
            : {}),
        },
      });

      await tx.issueUpdate.create({
        data: {
          issueId: issue.id,
          fromStatus: issue.status,
          status: target,
          note:
            note ||
            (input.action === "resume"
              ? "Work resumed on site."
              : target === "IN_PROGRESS"
                ? "Work started on site."
                : "Status updated."),
          actorId: user.id,
        },
      });

      const assignment = issue.assignments[0];
      if (assignment) {
        await tx.maintenanceAssignment.update({
          where: { id: assignment.id },
          data: {
            status: target === "RESOLVED" ? "COMPLETED" : "IN_PROGRESS",
            ...(target === "RESOLVED"
              ? { completedAt: new Date(), workNotes: note }
              : note
                ? { workNotes: note }
                : {}),
          },
        });
      }

      if (stored.length > 0) {
        await tx.issueImage.createMany({
          data: stored.map((image) => ({
            issueId: issue.id,
            kind: "COMPLETION" as const,
            url: image.storageKey,
            mimeType: image.mimeType,
            size: image.size,
            uploadedById: user.id,
          })),
        });
      }

      if (target === "RESOLVED") {
        await notify(tx, [issue.reportedById], {
          type: "ISSUE_RESOLVED",
          title: `Resolved: ${issue.complaintId}`,
          body: note,
          link: `/issues/${issue.id}`,
        });
      } else if (target === "ON_HOLD") {
        await notify(tx, [issue.reportedById], {
          type: "ISSUE_STATUS",
          title: `On hold: ${issue.complaintId}`,
          body: note,
          link: `/issues/${issue.id}`,
        });
      } else {
        await notify(tx, [issue.reportedById], {
          type: "ISSUE_STATUS",
          title: `${input.action === "resume" ? "Work resumed" : "Work started"}: ${issue.complaintId}`,
          body: `${issue.title} is now in progress.`,
          link: `/issues/${issue.id}`,
        });
      }
    });
  } catch (error) {
    if (stored.length > 0) await removeStoredImages(stored);
    console.error("staffIssueAction failed", error);
    return fail("The update could not be saved. Please try again.");
  }

  revalidateIssue(issue.id);
  return {
    success:
      target === "RESOLVED"
        ? "Task resolved and the student has been notified."
        : "Task updated.",
  };
}
