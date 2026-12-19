import Link from "next/link";
import { ArrowRight, GraduationCap, ShieldCheck, Wrench } from "lucide-react";

import { demoLoginAction } from "@/app/actions/auth";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { LoginForm } from "@/components/auth/login-form";
import { demoAccounts } from "@/lib/demo-accounts";
import { demoLoginsEnabled } from "@/lib/demo-mode";
import { riseDelay } from "@/lib/motion";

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
      <section className="relative hidden flex-col justify-between overflow-hidden bg-evergreen p-10 text-rail lg:flex">
        <span className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-rail/5 blur-3xl" aria-hidden />
        <svg viewBox="0 0 600 240" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-1/3 h-72 w-full opacity-30" aria-hidden>
          <path
            d="M0 150 C90 150 110 40 180 40 C250 40 260 200 330 200 C400 200 410 90 480 90 C540 90 560 140 600 140"
            fill="none"
            stroke="#f6f6f4"
            strokeWidth="2"
            pathLength={1}
            className="cp-draw"
          />
          <circle cx="180" cy="40" r="5" fill="#f6f6f4" />
          <circle cx="330" cy="200" r="5" fill="#a9a9a5" />
          <circle cx="480" cy="90" r="5" fill="#f6f6f4" />
        </svg>

        <div className="relative z-10 cp-rise">
          <Brand tone="light" href="/login" />
        </div>

        <div className="relative z-10 max-w-lg cp-rise" style={riseDelay(1)}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-rail-muted">
            One campus · one platform
          </p>
          <p className="mt-5 text-[48px] font-semibold leading-[1.02] tracking-[-0.045em]">
            Smarter solutions for the campus you live in.
          </p>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-rail-muted">
            Report infrastructure problems, follow every fix, and recover lost belongings through intelligent matching — all in one workspace.
          </p>
        </div>

        <ol className="relative z-10 grid gap-4 border-t border-rail/15 pt-6 sm:grid-cols-3 cp-rise" style={riseDelay(2)}>
          {capabilities.map((item) => (
            <li key={item.number}>
              <p className="text-[10px] font-semibold text-rail-muted">{item.number}</p>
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
        <div className="w-full max-w-md cp-rise" style={riseDelay(1)}>
          <div className="mb-10 lg:hidden">
            <Brand tone="dark" href="/login" />
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-moss">Workspace access</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-forest">Welcome back</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Sign in with your username or email, or use a demo account.
          </p>

          {registered ? (
            <p role="status" className="cp-rise mt-5 rounded-[14px] border border-forest/30 bg-sage/40 px-3 py-2.5 text-[13px] text-forest">
              Account created successfully. Sign in with your new username or email and password.
            </p>
          ) : null}
          {demoUnavailable ? (
            <p role="alert" className="cp-rise mt-5 rounded-[14px] border border-alert/40 bg-alert/10 px-3 py-2.5 text-[13px] text-[#963a33]">
              That demo account is unavailable. Try another demo account or sign in with your username or email.
            </p>
          ) : null}
          {accountDeleted ? (
            <p role="status" className="cp-rise mt-5 rounded-[14px] border border-forest/30 bg-sage/40 px-3 py-2.5 text-[13px] text-forest">
              Your account and its data were permanently deleted.
            </p>
          ) : null}
          {accountDeactivated ? (
            <p role="status" className="cp-rise mt-5 rounded-[14px] border border-forest/30 bg-sage/40 px-3 py-2.5 text-[13px] text-forest">
              Your account was deactivated because it has complaint or activity history. Contact campus operations to restore it.
            </p>
          ) : null}

          <div className="mt-8">
            <LoginForm />
          </div>

          <p className="mt-5 text-center text-[12px] text-ink-soft">
            New student?{" "}
            <Link
              href="/register"
              className="font-medium text-forest underline decoration-line underline-offset-4 hover:decoration-forest"
            >
              Create an account
            </Link>
          </p>

          {demosEnabled ? (
            <>
              <div className="my-7 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-moss">
                <span className="h-px flex-1 bg-line" />
                or continue with a demo account
                <span className="h-px flex-1 bg-line" />
              </div>

              <p className="mb-2 text-[11px] leading-relaxed text-ink-soft">
                Demo buttons sign in as seeded demo users. They do not use your registered account.
              </p>

              <div className="space-y-2">
                {demoAccounts.filter((user) => user.role !== "ADMIN").map((user) => {
                  const Icon = roleIcons[user.role];
                  return (
                    <form key={user.email} action={demoLoginAction}>
                      <input type="hidden" name="email" value={user.email} />
                      <button
                        type="submit"
                        className="group flex w-full cursor-pointer items-center justify-between rounded-[18px] border border-line bg-paper/70 px-3.5 py-3 text-left shadow-[inset_0_0_0_1px_var(--cp-rim)] backdrop-blur-xl transition duration-150 hover:-translate-y-px hover:bg-paper active:scale-[0.99]"
                      >
                        <span className="flex items-center gap-3">
                          <span className="rounded-full border border-line bg-ivory p-2 text-forest">
                            <Icon className="h-4 w-4" aria-hidden />
                          </span>
                          <span>
                            <span className="block text-[13px] font-medium text-forest">{user.name}</span>
                            <span className="block font-mono text-[10px] text-moss">{user.title}</span>
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 text-moss transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
                      </button>
                    </form>
                  );
                })}
              </div>
              <p className="mt-6 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-moss">
                Demo accounts · Password Campus@2026
              </p>
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}
