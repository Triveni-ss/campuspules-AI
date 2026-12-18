import { ArrowRight, GraduationCap, ShieldCheck, Wrench } from "lucide-react";
import Link from "next/link";

import { demoLoginAction } from "@/app/actions/auth";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { LoginForm } from "@/components/auth/login-form";
import { demoAccounts } from "@/lib/demo-accounts";
import { demoLoginsEnabled } from "@/lib/demo-mode";

const roleIcons = {
  STUDENT: GraduationCap,
  ADMIN: ShieldCheck,
  MAINTENANCE: Wrench,
};

const capabilities = [
  { number: "01", label: "Report", text: "Tell us what needs attention." },
  { number: "02", label: "Track", text: "Follow every fix to closure." },
  { number: "03", label: "Recover", text: "Find what the campus found." },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string | string[]; error?: string | string[]; account?: string | string[] }>;
}) {
  const params = await searchParams;
  const registered = params.registered === "1";
  const demoUnavailable = params.error === "demo-unavailable";
  const accountDeleted = params.account === "deleted";
  const accountDeactivated = params.account === "deactivated";
  const demosEnabled = demoLoginsEnabled();

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="campus-grid relative hidden flex-col justify-between overflow-hidden bg-evergreen p-10 text-rail lg:flex">
        <svg viewBox="0 0 600 240" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-1/3 h-72 w-full opacity-30" aria-hidden>
          <path
            d="M0 150 C90 150 110 40 180 40 C250 40 260 200 330 200 C400 200 410 90 480 90 C540 90 560 140 600 140"
            fill="none"
            stroke="#E9A15B"
            strokeWidth="2"
          />
          <circle cx="180" cy="40" r="5" fill="#E9A15B" />
          <circle cx="330" cy="200" r="5" fill="#DCE8DE" />
          <circle cx="480" cy="90" r="5" fill="#E9A15B" />
        </svg>

        <div className="relative z-10">
          <Brand tone="light" href="/login" />
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-rail-accent">
            One campus · one platform
          </p>
          <p className="mt-5 text-[42px] font-semibold leading-[1.05] tracking-[-0.04em]">
            Smarter solutions for the campus you live in.
          </p>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-rail-muted">
            Report infrastructure problems, follow every fix, and recover lost belongings through intelligent matching — all in one workspace.
          </p>
        </div>

        <ol className="relative z-10 grid gap-4 border-t border-paper/15 pt-6 sm:grid-cols-3">
          {capabilities.map((item) => (
            <li key={item.number}>
              <p className="font-mono text-[10px] text-rail-accent">{item.number}</p>
              <p className="mt-1 text-[13px] font-medium text-rail">{item.label}</p>
              <p className="mt-0.5 text-xs text-rail-muted">{item.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="relative flex items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="absolute right-5 top-5 sm:right-10 sm:top-8">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden">
            <Brand tone="dark" href="/login" />
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-moss">Workspace access</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-forest">Welcome back</h1>
          <p className="mt-2 text-sm text-ink-soft">Sign in with your registered campus email, or use a seeded demo account.</p>

          {registered && (
            <p
              role="status"
              className="mt-6 flex items-start gap-2 rounded-[4px] border border-forest/30 bg-sage/40 px-3 py-2.5 text-[13px] text-forest"
            >
              <span>Account created successfully. Sign in with your new email and password.</span>
            </p>
          )}
          {demoUnavailable && (
            <p
              role="alert"
              className="mt-6 flex items-start gap-2 rounded-[4px] border border-alert/40 bg-alert/10 px-3 py-2.5 text-[13px] text-[#963a33]"
            >
              <span>That demo account is unavailable. Try another demo account or sign in with your email.</span>
            </p>
          )}
          {accountDeleted && (
            <p
              role="status"
              className="mt-6 flex items-start gap-2 rounded-[4px] border border-forest/30 bg-sage/40 px-3 py-2.5 text-[13px] text-forest"
            >
              <span>Your account and its data were permanently deleted.</span>
            </p>
          )}
          {accountDeactivated && (
            <p
              role="status"
              className="mt-6 flex items-start gap-2 rounded-[4px] border border-forest/30 bg-sage/40 px-3 py-2.5 text-[13px] text-forest"
            >
              <span>
                Your account was deactivated because it has complaint or activity history. Contact campus operations
                to restore it.
              </span>
            </p>
          )}

          <div className="mt-8">
            <LoginForm />
          </div>

          <p className="mt-5 text-center text-sm text-ink-soft">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-medium text-forest underline decoration-transparent hover:decoration-forest">
              Create one
            </Link>
          </p>

          {demosEnabled ? (
            <>
              <div className="my-7 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.12em] text-moss">
                <span className="h-px flex-1 bg-line" />
                or continue with a demo account
                <span className="h-px flex-1 bg-line" />
              </div>

              <p className="mb-2 text-[11px] leading-relaxed text-ink-soft">
                Demo buttons sign in as seeded demo users. They do not use your registered account.
              </p>

              <div className="space-y-2">
                {demoAccounts.map((user) => {
                  const Icon = roleIcons[user.role];
                  return (
                    <form key={user.email} action={demoLoginAction}>
                      <input type="hidden" name="email" value={user.email} />
                      <button
                        type="submit"
                        className="flex w-full cursor-pointer items-center justify-between rounded-[4px] border border-line bg-paper px-3.5 py-3 text-left transition-colors duration-150 hover:border-forest hover:bg-sage/30"
                      >
                        <span className="flex items-center gap-3">
                          <span className="rounded-[3px] border border-line bg-ivory p-2 text-forest">
                            <Icon className="h-4 w-4" aria-hidden />
                          </span>
                          <span>
                            <span className="block text-[13px] font-medium text-forest">{user.name}</span>
                            <span className="block font-mono text-[10px] text-moss">{user.title}</span>
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 text-moss" aria-hidden />
                      </button>
                    </form>
                  );
                })}
              </div>
              <p className="mt-6 text-center font-mono text-[10px] uppercase tracking-[0.08em] text-moss">
                Demo accounts · Password Campus@2026
              </p>
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}
