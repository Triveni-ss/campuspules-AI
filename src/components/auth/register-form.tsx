"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff, Loader2, Mail, LockKeyhole, User } from "lucide-react";

import { registerAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

const fieldBaseClass =
  "h-11 w-full rounded-[4px] border border-line bg-paper pl-9 text-sm text-forest outline-none placeholder:text-moss focus:border-forest focus:ring-2 focus:ring-pulse/30";
const fieldClass = `${fieldBaseClass} pr-3`;
const passwordFieldClass = `${fieldBaseClass} pr-11`;
const labelClass = "mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-moss";
const toggleClass =
  "absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-[4px] text-moss transition-colors duration-150 hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pulse/50";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Creating account…
        </>
      ) : (
        "Create account"
      )}
    </Button>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, {});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <form action={action} className="space-y-4" noValidate>
      <div>
        <label htmlFor="name" className={labelClass}>
          Full name
        </label>
        <div className="relative">
          <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            minLength={2}
            maxLength={100}
            placeholder="Your full name"
            className={fieldClass}
            aria-invalid={Boolean(state.fieldErrors?.name)}
          />
        </div>
        {state.fieldErrors?.name && (
          <p className="mt-1 text-[11px] font-medium text-[#963a33]">{state.fieldErrors.name}</p>
        )}
      </div>

      <div>
        <label htmlFor="email" className={labelClass}>
          Email address <span className="text-alert">*</span>
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@campus.edu"
            className={fieldClass}
            aria-invalid={Boolean(state.fieldErrors?.email)}
          />
        </div>
        {state.fieldErrors?.email && (
          <p className="mt-1 text-[11px] font-medium text-[#963a33]">{state.fieldErrors.email}</p>
        )}
      </div>

      <div>
        <label htmlFor="password" className={labelClass}>
          Password <span className="text-alert">*</span>
        </label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={200}
            placeholder="At least 8 characters"
            className={passwordFieldClass}
            aria-invalid={Boolean(state.fieldErrors?.password)}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-controls="password"
            aria-pressed={showPassword}
            className={toggleClass}
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        </div>
        {state.fieldErrors?.password && (
          <p className="mt-1 text-[11px] font-medium text-[#963a33]">{state.fieldErrors.password}</p>
        )}
      </div>

      <div>
        <label htmlFor="confirmPassword" className={labelClass}>
          Confirm password <span className="text-alert">*</span>
        </label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            placeholder="Confirm your password"
            className={passwordFieldClass}
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((visible) => !visible)}
            aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
            aria-controls="confirmPassword"
            aria-pressed={showConfirmPassword}
            className={toggleClass}
          >
            {showConfirmPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        </div>
        {state.fieldErrors?.confirmPassword && (
          <p className="mt-1 text-[11px] font-medium text-[#963a33]">{state.fieldErrors.confirmPassword}</p>
        )}
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[4px] border border-alert/40 bg-alert/10 px-3 py-2.5 text-[13px] text-[#963a33]"
        >
          <span>{state.error}</span>
        </div>
      )}

      <SubmitButton />
    </form>
  );
}