#!/usr/bin/env tsx
/**
 * Create a new user in the CampusPulse database.
 * Usage: npx tsx scripts/create-user.ts --username=user.name --name="User Name" --email=user@example.com --role=STUDENT --password=secret123
 */

import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";
import { parseArgs } from "node:util";

const prisma = new PrismaClient();
const USERNAME = /^[a-z0-9][a-z0-9._-]{2,29}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

type Role = "STUDENT" | "ADMIN" | "MAINTENANCE";

interface Args {
  username: string;
  email: string;
  name: string;
  role: Role;
  password: string;
  department?: string;
}

function parseCliArgs(): Args {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
      username: { type: "string", short: "u" },
      email: { type: "string", short: "e" },
      name: { type: "string", short: "n" },
      role: { type: "string", short: "r" },
      password: { type: "string", short: "p" },
      department: { type: "string", short: "d" },
      help: { type: "boolean", short: "h" },
    },
    allowPositionals: true,
  });

  if (values.help || positionals.length > 0) {
    console.log(`
Create a new CampusPulse user

Usage:
  npx tsx scripts/create-user.ts --username=user.name --name="User Name" --email=user@example.com --role=STUDENT --password=secret123 [--department=electrical]

Options:
  -u, --username     Unique username, 3-30 chars: lowercase letters, numbers, dots, dashes or underscores (required)
  -e, --email        User email (required)
  -n, --name         User full name (required)
  -r, --role         Role: STUDENT | ADMIN | MAINTENANCE (required)
  -p, --password     Password (required)
  -d, --department   Department slug for MAINTENANCE role (optional)
  -h, --help         Show this help
`);
    process.exit(0);
  }

  const missing: string[] = [];
  if (!values.username) missing.push("--username");
  if (!values.email) missing.push("--email");
  if (!values.name) missing.push("--name");
  if (!values.role) missing.push("--role");
  if (!values.password) missing.push("--password");

  if (missing.length > 0) {
    console.error(`Missing required arguments: ${missing.join(", ")}`);
    console.error("Run with --help for usage.");
    process.exit(1);
  }

  const username = values.username!.trim().toLowerCase();
  const email = values.email!.trim().toLowerCase();
  const name = values.name!.trim();
  const role = values.role!.trim().toUpperCase() as Role;

  if (!USERNAME.test(username)) {
    console.error("Invalid username. Use 3-30 lowercase letters, numbers, dots, dashes or underscores.");
    process.exit(1);
  }
  if (!EMAIL.test(email)) {
    console.error("Invalid email address.");
    process.exit(1);
  }
  if (name.length < 2 || name.length > 80) {
    console.error("Name must be 2-80 characters.");
    process.exit(1);
  }
  if (!["STUDENT", "ADMIN", "MAINTENANCE"].includes(role)) {
    console.error(`Invalid role: ${values.role}. Must be STUDENT, ADMIN, or MAINTENANCE.`);
    process.exit(1);
  }
  if (values.password!.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }

  if (role === "MAINTENANCE" && !values.department) {
    console.warn("Warning: MAINTENANCE role should have a department. Use --department=<slug>");
  }

  return {
    username,
    email,
    name,
    role,
    password: values.password!,
    department: values.department?.trim().toLowerCase(),
  };
}

async function main() {
  const args = parseCliArgs();

  // Validate department exists if provided
  let departmentId: string | null = null;
  if (args.department) {
    const dept = await prisma.department.findUnique({ where: { slug: args.department } });
    if (!dept) {
      console.error(`Department with slug "${args.department}" not found.`);
      console.log("Available departments:");
      const departments = await prisma.department.findMany({ select: { slug: true, name: true } });
      departments.forEach((d) => console.log(`  - ${d.slug} (${d.name})`));
      process.exit(1);
    }
    departmentId = dept.id;
  }

  // Check if user already exists
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: args.email }, { username: args.username }] },
    select: { email: true },
  });
  if (existing) {
    console.error(`An account with that ${existing.email === args.email ? "email" : "username"} already exists.`);
    process.exit(1);
  }

  // Create user
  const user = await prisma.user.create({
    data: {
      name: args.name,
      username: args.username,
      email: args.email,
      role: args.role,
      passwordHash: hashPassword(args.password),
      departmentId,
      isActive: true,
    },
  });

  console.log("User created successfully.");
  console.log(`  ID: ${user.id}`);
  console.log(`  Name: ${user.name}`);
  console.log(`  Username: ${user.username}`);
  console.log(`  Email: ${user.email}`);
  console.log(`  Role: ${user.role}`);
  console.log(`  Department: ${user.departmentId ? departmentId : "none"}`);
}

main()
  .catch((error) => {
    console.error("Error:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
