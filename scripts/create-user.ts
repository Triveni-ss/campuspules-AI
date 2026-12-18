#!/usr/bin/env tsx
/**
 * Create a new user in the CampusPulse database.
 * Usage: npx tsx scripts/create-user.ts --email=user@example.com --name="User Name" --role=STUDENT --password=secret123
 */

import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";
import { parseArgs } from "node:util";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

type Role = "STUDENT" | "ADMIN" | "MAINTENANCE";

interface Args {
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
  npx tsx scripts/create-user.ts --email=user@example.com --name="User Name" --role=STUDENT --password=secret123 [--department=electrical]

Options:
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
  if (!values.email) missing.push("--email");
  if (!values.name) missing.push("--name");
  if (!values.role) missing.push("--role");
  if (!values.password) missing.push("--password");

  if (missing.length > 0) {
    console.error(`Missing required arguments: ${missing.join(", ")}`);
    console.error("Run with --help for usage.");
    process.exit(1);
  }

  // At this point we know role is defined due to the check above
  const role = values.role!.toUpperCase() as Role;
  if (!["STUDENT", "ADMIN", "MAINTENANCE"].includes(role)) {
    console.error(`Invalid role: ${values.role}. Must be STUDENT, ADMIN, or MAINTENANCE.`);
    process.exit(1);
  }

  if (role === "MAINTENANCE" && !values.department) {
    console.warn("Warning: MAINTENANCE role should have a department. Use --department=<slug>");
  }

  return {
    email: values.email!,
    name: values.name!,
    role,
    password: values.password!,
    department: values.department,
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
      departments.forEach((d: { slug: string; name: string }) => console.log(`  - ${d.slug} (${d.name})`));
      process.exit(1);
    }
    departmentId = dept.id;
  }

  // Check if user already exists
  const existing = await prisma.user.findUnique({ where: { email: args.email } });
  if (existing) {
    console.error(`User with email "${args.email}" already exists.`);
    process.exit(1);
  }

  // Create user
  const user = await prisma.user.create({
    data: {
      name: args.name,
      email: args.email,
      role: args.role,
      passwordHash: hashPassword(args.password),
      departmentId,
      isActive: true,
    },
  });

  console.log(`✓ User created successfully!`);
  console.log(`  ID: ${user.id}`);
  console.log(`  Name: ${user.name}`);
  console.log(`  Email: ${user.email}`);
  console.log(`  Role: ${user.role}`);
  console.log(`  Department: ${user.departmentId ? departmentId : "none"}`);
}

main()
  .catch((error) => {
    console.error("Error:", error.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });