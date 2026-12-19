"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { demoAccounts, demoLoginEnabled } from "@/lib/demo-accounts";
import { isDemoEmail } from "@/lib/demo-mode";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { clearSession, createSession, getSession } from "@/lib/session";
import { STUDENT_LINK_COUNTS } from "@/lib/students";

const credentials = z.object({
  identifier: z.string().trim().min(1).max(200),
  password: z.string().min(1).max(200),
});

export type LoginState = { error?: string };

function identifierWhere(raw: string) {
  const identifier = raw.trim().toLowerCase();
  return identifier.includes("@")
    ? ({ email: { equals: identifier, mode: "insensitive" as const } } as const)
    : ({ username: identifier } as const);
}

export async function loginAction(_state: LoginState, formData: FormData): Promise<LoginState> {
  const rawIdentifier = formData.get("identifier") ?? formData.get("email");
  const parsed = credentials.safeParse({
    identifier: typeof rawIdentifier === "string" ? rawIdentifier : "",
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "Enter your email or username and password." };
  }

  const user = await prisma.user.findFirst({
    where: identifierWhere(parsed.data.identifier),
    select: { id: true, isActive: true, passwordHash: true },
  });

  if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return { error: "Incorrect email, username, or password." };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name.").max(80, "Keep your name under 80 characters."),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^[a-z0-9][a-z0-9._-]{2,29}$/,
        "Use 3-30 lowercase letters, numbers, dots, dashes or underscores.",
      ),
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    password: z.string().min(8, "Use at least 8 characters.").max(200),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type RegisterState = { error?: string; fieldErrors?: Record<string, string> };

function fieldErrors(error: z.ZodError): RegisterState {
  const flat = z.flattenError(error) as { fieldErrors: Record<string, string[] | undefined> };
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(flat.fieldErrors)) {
    if (messages?.[0]) result[key] = messages[0];
  }
  return { error: "Check the highlighted fields.", fieldErrors: result };
}

export async function registerAction(
  _state: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    username: formData.get("username"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;

  const [emailTaken, usernameTaken] = await Promise.all([
    prisma.user.findFirst({
      where: { email: { equals: input.email, mode: "insensitive" } },
      select: { id: true },
    }),
    prisma.user.findUnique({ where: { username: input.username }, select: { id: true } }),
  ]);

  const conflicts: Record<string, string> = {};
  if (emailTaken) conflicts.email = "An account with this email already exists.";
  if (usernameTaken) conflicts.username = "That username is already taken.";
  if (Object.keys(conflicts).length > 0) {
    return { error: "Choose a different username or email.", fieldErrors: conflicts };
  }

  try {
    // Public registration always creates a STUDENT; elevated roles are provisioned separately.
    const user = await prisma.user.create({
      data: {
        name: input.name,
        username: input.username,
        email: input.email,
        passwordHash: hashPassword(input.password),
        role: "STUDENT",
      },
      select: { id: true },
    });
    await createSession(user.id);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "P2002") {
      return {
        error: "That username or email is already in use.",
        fieldErrors: { username: "Try another username.", email: "Try another email." },
      };
    }
    console.error("registerAction failed", error);
    return { error: "The account could not be created. Please try again." };
  }

  redirect("/dashboard");
}

export async function demoLoginAction(formData: FormData) {
  if (!demoLoginEnabled()) redirect("/login?error=demo-unavailable");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "").trim().toUpperCase();
  // Email selects a specific demo account; role keeps the sidebar switch working.
  // Only allowlisted demo emails are accepted - never an arbitrary address.
  const account = email
    ? demoAccounts.find((candidate) => candidate.email === email)
    : demoAccounts.find((candidate) => candidate.role === role);
  if (!account) redirect("/login?error=demo-unavailable");
  if (account.role === "ADMIN") redirect("/login?error=demo-unavailable");

  const user = await prisma.user.findUnique({
    where: { email: account.email },
    select: { id: true, isActive: true },
  });
  if (!user || !user.isActive) redirect("/login?error=demo-unavailable");

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

export type DeleteAccountState = { error?: string };

/**
 * Student self-delete. Accounts with no linked records are removed
 * permanently. Accounts with complaint or other history are deactivated so
 * campus records survive, matching the existing isActive login guard.
 * Seeded demo accounts are never deletable, and only STUDENT sessions can
 * invoke this action.
 */
export async function deleteOwnAccountAction(
  _state: DeleteAccountState,
  formData: FormData,
): Promise<DeleteAccountState> {
  if (formData.get("confirm") !== "delete") {
    return { error: "Confirm account deletion to continue." };
  }

  const current = await getSession();
  if (!current) redirect("/login");
  if (current.role !== "STUDENT") redirect("/dashboard");
  if (isDemoEmail(current.email)) return { error: "Demo accounts cannot be deleted." };

  const account = await prisma.user.findUnique({
    where: { id: current.id },
    select: {
      id: true,
      role: true,
      email: true,
      _count: { select: STUDENT_LINK_COUNTS },
    },
  });
  if (!account) redirect("/login");
  if (account.role !== "STUDENT") redirect("/dashboard");
  if (isDemoEmail(account.email)) return { error: "Demo accounts cannot be deleted." };

  const hasRecords = Object.values(account._count).some((count) => count > 0);
  let outcome: "deleted" | "deactivated" = "deleted";

  if (hasRecords) {
    await prisma.user.update({ where: { id: account.id }, data: { isActive: false } });
    outcome = "deactivated";
  } else {
    try {
      await prisma.user.delete({ where: { id: account.id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        // A record was linked between the check and the delete; keep history.
        await prisma.user.update({ where: { id: account.id }, data: { isActive: false } });
        outcome = "deactivated";
      } else if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025")) {
        console.error("deleteOwnAccountAction failed:", error);
        return { error: "We could not delete your account right now. Please try again." };
      }
    }
  }

  await clearSession();
  redirect(`/login?account=${outcome}`);
}
