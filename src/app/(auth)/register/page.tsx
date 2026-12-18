import Link from "next/link";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { RegisterForm } from "@/components/auth/register-form";

export default function RegisterPage() {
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
          <Brand tone="light" href="/register" />
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-rail-accent">
            One campus · one platform
          </p>
          <p className="mt-5 text-[42px] font-semibold leading-[1.05] tracking-[-0.04em]">
            Create your CampusPulse account
          </p>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-rail-muted">
            Report infrastructure problems, follow every fix, and recover lost belongings — all in one workspace.
          </p>
        </div>

        <ol className="relative z-10 grid gap-4 border-t border-paper/15 pt-6 sm:grid-cols-3">
          {[
            { number: "01", label: "Report", text: "Tell us what needs attention." },
            { number: "02", label: "Track", text: "Follow every fix to closure." },
            { number: "03", label: "Recover", text: "Find what the campus found." },
          ].map((item) => (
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
            <Brand tone="dark" href="/register" />
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-moss">Create account</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-forest">Join CampusPulse</h1>
          <p className="mt-2 text-sm text-ink-soft">Create a student account with your campus email.</p>

          <div className="mt-8">
            <RegisterForm />
          </div>

          <p className="mt-6 text-center text-sm text-ink-soft">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-forest underline decoration-transparent hover:decoration-forest">
              Sign in
            </Link>
          </p>

          <p className="mt-8 text-center font-mono text-[10px] uppercase tracking-[0.08em] text-moss">
            Student accounts only · Admin and Maintenance staff accounts are provisioned by campus operations
          </p>
        </div>
      </section>
    </div>
  );
}