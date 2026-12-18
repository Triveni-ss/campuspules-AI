import "server-only";

import { demoAccounts } from "@/lib/demo-accounts";

const demoEmails = new Set(demoAccounts.map((account) => account.email.trim().toLowerCase()));

/** True only for the seeded demo identities, never for self-registered accounts. */
export function isDemoEmail(email: string) {
  return demoEmails.has(email.trim().toLowerCase());
}

/**
 * Demo logins are convenient locally but must not be reachable in production
 * unless explicitly enabled. When the variable is absent, allow demo logins in
 * development and disable them in production.
 */
export function demoLoginsEnabled() {
  const configured = process.env.ENABLE_DEMO_LOGINS?.trim().toLowerCase();
  if (configured === "true") return true;
  if (configured === "false") return false;
  return process.env.NODE_ENV !== "production";
}
