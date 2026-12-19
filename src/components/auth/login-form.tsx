"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { LockKeyhole, UserRound } from "lucide-react";

import { loginAction, type LoginState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

type LoginAction = (state: LoginState, formData: FormData) => Promise<LoginState>;

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Signing in…" : label}
    </Button>
  );
}

export function LoginForm({
  action = loginAction,
  identifierPlaceholder = "username or you@campus.edu",
  passwordPlaceholder = "Your password",
  submitLabel = "Sign in",
}: {
  action?: LoginAction;
  identifierPlaceholder?: string;
  passwordPlaceholder?: string;
  submitLabel?: string;
}) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="identifier" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-moss">
          Email or username
        </label>
        <div className="relative">
          <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
          <input
            id="identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            required
            placeholder={identifierPlaceholder}
            className="h-11 w-full rounded-[14px] border border-line bg-paper pl-9 pr-3 text-sm text-forest outline-none placeholder:text-moss focus:border-forest focus:ring-2 focus:ring-pulse/30"
          />
        </div>
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-moss">
          Password
        </label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder={passwordPlaceholder}
            className="h-11 w-full rounded-[14px] border border-line bg-paper pl-9 pr-3 text-sm text-forest outline-none placeholder:text-moss focus:border-forest focus:ring-2 focus:ring-pulse/30"
          />
        </div>
      </div>
      {state.error ? (
        <p role="alert" className="cp-rise rounded-[14px] border border-alert/40 bg-alert/10 px-3 py-2 text-xs text-alert">
          {state.error}
        </p>
      ) : null}
      <SubmitButton label={submitLabel} />
    </form>
  );
}
