"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { demoAccounts } from "@/lib/demo-accounts";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { clearSession, createSession, requireRole } from "@/lib/session";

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

async function authenticate(identifier: string, password: string) {
  const user = await prisma.user.findFirst({
    where: identifierWhere(identifier),
    select: { id: true, role: true, isActive: true, passwordHash: true },
  });

  if (!user || !user.isActive || !verifyPassword(password, user.passwordHash)) return null;
  return user;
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

  const user = await authenticate(parsed.data.identifier, parsed.data.password);
  if (!user) {
    return { error: "Incorrect email, username, or password." };
  }
  if (user.role === "MAINTENANCE") {
    return { error: "Maintenance staff sign in on the maintenance login page." };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function maintenanceLoginAction(
  _state: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const rawIdentifier = formData.get("identifier");
  const parsed = credentials.safeParse({
    identifier: typeof rawIdentifier === "string" ? rawIdentifier : "",
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "Enter your username and password." };
  }

  const user = await authenticate(parsed.data.identifier, parsed.data.password);
  if (!user || user.role !== "MAINTENANCE") {
    return { error: "Incorrect username or password, or this is not a maintenance account." };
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
        "Use 3–30 lowercase letters, numbers, dots, dashes or underscores.",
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

function fieldErrors(error: z.ZodError): { error: string; fieldErrors: Record<string, string> } {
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

const maintenanceWorkerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter the worker's full name.")
      .max(80, "Keep the name under 80 characters."),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^[a-z0-9][a-z0-9._-]{2,29}$/,
        "Use 3–30 lowercase letters, numbers, dots, dashes or underscores.",
      ),
    password: z.string().min(8, "Use at least 8 characters.").max(200),
    confirmPassword: z.string().min(1, "Confirm the password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type CreateWorkerState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  createdUsername?: string;
};

export async function createMaintenanceWorkerAction(
  _state: CreateWorkerState,
  formData: FormData,
): Promise<CreateWorkerState> {
  await requireRole("ADMIN");

  const parsed = maintenanceWorkerSchema.safeParse({
    name: formData.get("name"),
    username: formData.get("username"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);

  const input = parsed.data;
  // The worker signs in with the username; the email is an internal unique key.
  const email = `${input.username}@maintenance.campuspulse.local`;
  const [usernameTaken, emailTaken] = await Promise.all([
    prisma.user.findUnique({ where: { username: input.username }, select: { id: true } }),
    prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    }),
  ]);

  const conflicts: Record<string, string> = {};
  if (usernameTaken) conflicts.username = "That username is already taken.";
  if (emailTaken) conflicts.username = "That username is already in use.";
  if (Object.keys(conflicts).length > 0) {
    return { error: "Choose a different username.", fieldErrors: conflicts };
  }

  try {
    await prisma.user.create({
      data: {
        name: input.name,
        username: input.username,
        email,
        passwordHash: hashPassword(input.password),
        role: "MAINTENANCE",
      },
    });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "P2002") {
      return {
        error: "That username is already in use.",
        fieldErrors: { username: "Try another username." },
      };
    }
    console.error("createMaintenanceWorkerAction failed", error);
    return { error: "The worker account could not be created. Please try again." };
  }

  revalidatePath("/admin/maintenance-workers");
  return { createdUsername: input.username };
}

export async function setMaintenanceWorkerActiveAction(formData: FormData) {
  await requireRole("ADMIN");

  const id = String(formData.get("id") ?? "");
  const isActive = formData.get("isActive") === "true";
  if (!id) return;

  const worker = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!worker || worker.role !== "MAINTENANCE") return;

  await prisma.user.update({ where: { id }, data: { isActive } });
  revalidatePath("/admin/maintenance-workers");
}

export async function demoLoginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const role = String(formData.get("role") ?? "");
  // Email selects a specific demo account; role keeps the sidebar switch working.
  // Only allowlisted demo emails are accepted — never an arbitrary address.
  const account = email
    ? demoAccounts.find((candidate) => candidate.email === email)
    : demoAccounts.find((candidate) => candidate.role === role);
  if (!account) redirect("/login?error=demo-unavailable");
  if (account.role !== "STUDENT") redirect("/login?error=demo-unavailable");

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
