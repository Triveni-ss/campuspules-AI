import "server-only";

import { isDemoEmail } from "@/lib/demo-mode";
import { prisma } from "@/lib/prisma";

/**
 * Every relation that would be affected by removing a student account.
 * Used to decide whether an account is empty enough to delete safely.
 */
export const STUDENT_LINK_COUNTS = {
  reportedIssues: true,
  assignedIssues: true,
  issueImages: true,
  issueUpdates: true,
  assignmentsMade: true,
  assignmentsReceived: true,
  lostItems: true,
  foundItems: true,
  claims: true,
  verifiedClaims: true,
  recoveriesTo: true,
  recoveriesConfirmed: true,
  notifications: true,
  audits: true,
} as const;

export type StudentDirectoryEntry = {
  id: string;
  name: string;
  isDemo: boolean;
};

/**
 * Read-only student directory shown on the student dashboard. Only names and
 * a demo label leave this module; emails and password hashes are never
 * returned, and real students are listed ahead of seeded demo identities.
 */
export async function getStudentDirectory(): Promise<StudentDirectoryEntry[]> {
  const students = await prisma.user.findMany({
    where: { role: "STUDENT", isActive: true },
    select: { id: true, name: true, email: true },
    orderBy: [{ createdAt: "asc" }],
  });

  return students
    .map((student) => ({
      id: student.id,
      name: student.name,
      isDemo: isDemoEmail(student.email),
    }))
    .sort((a, b) => Number(a.isDemo) - Number(b.isDemo) || a.name.localeCompare(b.name));
}
