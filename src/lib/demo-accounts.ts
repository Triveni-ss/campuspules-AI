import type { Role } from "@/lib/domain";

// Seeded demo accounts. Maintenance workers are created by an administrator
// and sign in at /maintenance/login; they are not listed here.
export const demoAccounts: {
  role: Role;
  name: string;
  username: string;
  email: string;
  title: string;
}[] = [
  {
    role: "STUDENT",
    name: "Aarav Sharma",
    username: "student",
    email: "student@campuspulse.demo",
    title: "B.Tech Computer Science, Year 3",
  },
  {
    role: "ADMIN",
    name: "Meera Iyer",
    username: "admin",
    email: "admin@campuspulse.demo",
    title: "Campus Operations Administrator",
  },
];

export const DEMO_PASSWORD = "Campus@2026";

// One-click demo sign-in is on by default for local/demo use. Set
// DEMO_LOGIN="disabled" in a real deployment so only password login works.
export function demoLoginEnabled() {
  return process.env.DEMO_LOGIN !== "disabled";
}
