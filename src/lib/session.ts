import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { Role } from "@/lib/domain";
import { prisma } from "@/lib/prisma";

const COOKIE = "campuspulse_session";
const RETURN_COOKIE = "campuspulse_demo_return";
const RETURN_TTL_SECONDS = 60 * 60;
// shortcut: dev-only fallback secret; set SESSION_SECRET in any deployed environment.
const SECRET = process.env.SESSION_SECRET ?? "campuspulse-demo-secret-change-me";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string | null;
  departmentName: string | null;
};

function sign(value: string) {
  const payload = Buffer.from(value).toString("base64url");
  const mac = createHmac("sha256", SECRET).update(payload).digest("base64url");
  return `${payload}.${mac}`;
}

function read(token?: string) {
  if (!token) return null;
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return null;
  const expected = createHmac("sha256", SECRET).update(payload).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return Buffer.from(payload, "base64url").toString("utf8");
}

export async function createSession(userId: string) {
  const store = await cookies();
  store.set(COOKIE, sign(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(COOKIE);
}

/**
 * Remembers the real account that was active before an intentional demo
 * preview. The value is signed and short-lived; it is only read by server
 * actions and is never available to client JavaScript.
 */
export async function createReturnAccount(userId: string) {
  const store = await cookies();
  store.set(RETURN_COOKIE, sign(`${userId}|${Date.now() + RETURN_TTL_SECONDS * 1000}`), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: RETURN_TTL_SECONDS,
  });
}

export async function clearReturnAccount() {
  const store = await cookies();
  store.delete(RETURN_COOKIE);
}

async function loadUser(userId: string): Promise<SessionUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      departmentId: true,
      department: { select: { name: true } },
    },
  });

  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Role,
    departmentId: user.departmentId,
    departmentName: user.department?.name ?? null,
  };
}

function readReturnUserId(token?: string) {
  const value = read(token);
  if (!value) return null;

  const separator = value.lastIndexOf("|");
  if (separator < 1) return null;

  const userId = value.slice(0, separator);
  const expiresAt = Number(value.slice(separator + 1));
  if (!userId || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;

  return userId;
}

export async function getReturnAccount() {
  const store = await cookies();
  const userId = readReturnUserId(store.get(RETURN_COOKIE)?.value);
  if (!userId) return null;
  return loadUser(userId);
}

// Role and account state come from the database on every request; the cookie
// only carries a signed user id.
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const userId = read(store.get(COOKIE)?.value);
  if (!userId) return null;
  return loadUser(userId);
});

export async function requireUser() {
  const user = await getSession();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(role: Role) {
  const user = await requireUser();
  if (user.role !== role) redirect("/dashboard");
  return user;
}

export async function requireAnyRole(roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard");
  return user;
}
