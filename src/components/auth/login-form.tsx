"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { LockKeyhole, Mail } from "lucide-react";

import { loginAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Signing in…" : "Sign in"}
    </Button>
  );
}

export function LoginForm() {
  const [state, action] = useActionState(loginAction, {});

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-moss">
          Email address
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@campus.edu"
            className="h-11 w-full rounded-[4px] border border-line bg-paper pl-9 pr-3 text-sm text-forest outline-none placeholder:text-moss focus:border-forest focus:ring-2 focus:ring-pulse/30"
          />
        </div>
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-moss">
          Password
        </label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Your password"
            className="h-11 w-full rounded-[4px] border border-line bg-paper pl-9 pr-3 text-sm text-forest outline-none placeholder:text-moss focus:border-forest focus:ring-2 focus:ring-pulse/30"
          />
        </div>
      </div>
      {state.error ? (
        <p role="alert" className="rounded-[4px] border border-alert/40 bg-alert/10 px-3 py-2 text-xs text-[#963a33]">
          {state.error}
        </p>
      ) : null}
      <SubmitButton />
    </form>
  );
}
