"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { demoAccounts } from "@/lib/demo-accounts";
import { demoLoginsEnabled, isDemoEmail } from "@/lib/demo-mode";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { STUDENT_LINK_COUNTS } from "@/lib/students";
import {
  clearReturnAccount,
  clearSession,
  createReturnAccount,
  createSession,
  getReturnAccount,
  getSession,
} from "@/lib/session";

const credentials = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(100),
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    password: z.string().min(8, "Password must be at least 8 characters.").max(200),
    confirmPassword: z.string().min(1),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type LoginState = { error?: string };

export type RegisterState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

function resolveDemoAccount(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "").trim().toUpperCase();

  return email
    ? demoAccounts.find((candidate) => candidate.email === email)
    : demoAccounts.find((candidate) => candidate.role === role);
}

export async function loginAction(_state: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = credentials.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Enter a valid email and password." };

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, isActive: true, passwordHash: true },
  });

  if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return { error: "Email or password is incorrect." };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function registerAction(_state: RegisterState, formData: FormData): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    const flat = z.flattenError(parsed.error) as { fieldErrors: Record<string, string[] | undefined> };
    const fieldErrors: Record<string, string> = {};
    for (const [key, messages] of Object.entries(flat.fieldErrors)) {
      if (messages?.[0]) fieldErrors[key] = messages[0];
    }
    return { error: "Check the highlighted fields.", fieldErrors };
  }

  const { name, email, password } = parsed.data;

  // Public registration always creates a Student account. Admin and
  // Maintenance Staff accounts are provisioned internally, so any submitted
  // account type or role field is ignored rather than trusted.
  const role = "STUDENT";

  try {
    // Emails are stored normalized (trimmed + lowercase), so this also blocks
    // duplicates that differ only by letter case or surrounding whitespace.
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return { error: "An account with this email already exists.", fieldErrors: { email: "Email already registered." } };
    }

    // Public signup is Student-only; privileged accounts are provisioned
    // outside this action.
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        role,
        isActive: true,
      },
    });
  } catch (error) {
    console.error("registerAction failed:", error);

    // Handles the race where two requests register the same email at once;
    // the database's unique index on User.email is the source of truth.
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return { error: "An account with this email already exists.", fieldErrors: { email: "Email already registered." } };
      }
      if (error.code === "P2021" || error.code === "P2022") {
        return { error: "The account database is not set up yet. Please apply the database migration and try again." };
      }
      if (error.code === "P1001" || error.code === "P1002" || error.code === "P1008" || error.code === "P1017") {
        return { error: "Registration is unavailable because the account database cannot be reached. Please try again in a moment." };
      }
      return { error: "We could not save your account because of a database error. Please try again." };
    }

    if (error instanceof Prisma.PrismaClientInitializationError) {
      if (/Environment variable not found|DATABASE_URL/i.test(error.message)) {
        return { error: "Registration is unavailable because the database connection is not configured. Please contact the site administrator." };
      }
      return { error: "Registration is unavailable because the account database cannot be reached. Please try again in a moment." };
    }

    return { error: "We could not create your account right now. Please try again." };
  }

  // Send the new account to the existing login page to sign in themselves.
  redirect("/login?registered=1");
}

export async function demoLoginAction(formData: FormData) {
  if (!demoLoginsEnabled()) redirect("/login?error=demo-unavailable");

  // A demo button must never replace a real authenticated account. Demo
  // previews from inside the app use previewDemoAction, which preserves a
  // signed return pointer to the real account.
  const current = await getSession();
  if (current && !isDemoEmail(current.email)) redirect("/dashboard");

  const account = resolveDemoAccount(formData);
  if (!account) redirect("/login?error=demo-unavailable");

  const user = await prisma.user.findUnique({
    where: { email: account.email },
    select: { id: true, isActive: true },
  });
  if (!user || !user.isActive) redirect("/login?error=demo-unavailable");

  await createSession(user.id);
  redirect("/dashboard");
}

/**
 * Intentional demo preview used from the authenticated sidebar. A real
 * account is remembered in a signed, short-lived cookie so the user can
 * return to their own identity without signing in again.
 */
export async function previewDemoAction(formData: FormData) {
  if (!demoLoginsEnabled()) redirect("/dashboard");

  const account = resolveDemoAccount(formData);
  if (!account) redirect("/dashboard");

  const user = await prisma.user.findUnique({
    where: { email: account.email },
    select: { id: true, isActive: true },
  });
  if (!user || !user.isActive) redirect("/dashboard");

  const current = await getSession();
  if (current && !isDemoEmail(current.email)) {
    await createReturnAccount(current.id);
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function returnToAccountAction() {
  const account = await getReturnAccount();
  if (!account) redirect("/login");

  await createSession(account.id);
  await clearReturnAccount();
  redirect("/dashboard");
}

export async function logoutAction() {
  await clearSession();
  await clearReturnAccount();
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
  await clearReturnAccount();
  redirect(`/login?account=${outcome}`);
}
