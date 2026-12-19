import "server-only";

import { demoAccounts, demoLoginEnabled } from "@/lib/demo-accounts";

const demoEmails = new Set([
  ...demoAccounts.map((account) => account.email.trim().toLowerCase()),
  // Additional seeded student identities that are not one-click login buttons.
  "sana@campuspulse.demo",
  "kabir@campuspulse.demo",
  "isha@campuspulse.demo",
]);

/** True only for the seeded demo identities, never for self-registered accounts. */
export function isDemoEmail(email: string) {
  return demoEmails.has(email.trim().toLowerCase());
}

/**
 * One-click demo sign-in follows the existing DEMO_LOGIN policy. Set
 * DEMO_LOGIN="disabled" in a real deployment so only password login works.
 */
export function demoLoginsEnabled() {
  return demoLoginEnabled();
}
