import Link from "next/link";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { LoginForm } from "@/components/auth/login-form";
import { riseDelay } from "@/lib/motion";

const capabilities = [
  { number: "01", label: "Report", text: "Tell us what needs attention." },
  { number: "02", label: "Track", text: "Follow every fix to closure." },
  { number: "03", label: "Recover", text: "Find what the campus found." },
];

export default function LoginPage() {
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
          <p className="mt-2 text-sm text-ink-soft">Sign in with your username or email.</p>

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

          <p className="mt-3 text-center text-[12px] text-ink-soft">
            Maintenance staff?{" "}
            <Link
              href="/maintenance/login"
              className="font-medium text-forest underline decoration-line underline-offset-4 hover:decoration-forest"
            >
              Sign in to the work queue
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
