"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AtSign, LockKeyhole, UserRound } from "lucide-react";

import { createMaintenanceWorkerAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

const inputClass =
  "h-11 w-full rounded-[14px] border border-line bg-paper pl-9 pr-3 text-sm text-forest outline-none placeholder:text-moss focus:border-forest focus:ring-2 focus:ring-pulse/30";
const labelClass =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-moss";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Creating account…" : "Create maintenance account"}
    </Button>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="cp-rise mt-1 text-[11px] font-medium text-alert">{message}</p>;
}

export function MaintenanceWorkerForm() {
  const [state, action] = useActionState(createMaintenanceWorkerAction, {});
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-4">
      {state.error ? (
        <p role="alert" className="cp-rise rounded-[14px] border border-alert/40 bg-alert/10 px-3 py-2 text-xs text-alert">
          {state.error}
        </p>
      ) : null}
      {state.createdUsername ? (
        <p role="status" className="cp-rise rounded-[14px] border border-forest/30 bg-sage/60 px-3 py-2 text-xs leading-relaxed text-forest">
          Account created for <span className="font-mono font-semibold">{state.createdUsername}</span>. Share the
          username and password you set with the worker.
        </p>
      ) : null}
      <div>
        <label htmlFor="worker-name" className={labelClass}>
          Full name
        </label>
        <div className="relative">
          <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
          <input
            id="worker-name"
            name="name"
            type="text"
            autoComplete="off"
            required
            placeholder="Ravi Kumar"
            className={inputClass}
            aria-invalid={Boolean(errors.name)}
          />
        </div>
        <FieldError message={errors.name} />
      </div>
      <div>
        <label htmlFor="worker-username" className={labelClass}>
          Username
        </label>
        <div className="relative">
          <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
          <input
            id="worker-username"
            name="username"
            type="text"
            autoComplete="off"
            required
            minLength={3}
            maxLength={30}
            placeholder="ravi.kumar"
            className={inputClass}
            aria-invalid={Boolean(errors.username)}
          />
        </div>
        <FieldError message={errors.username} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="worker-password" className={labelClass}>
            Password
          </label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
            <input
              id="worker-password"
              name="password"
              type="password"
              autoComplete="off"
              required
              minLength={8}
              placeholder="At least 8 characters"
              className={inputClass}
              aria-invalid={Boolean(errors.password)}
            />
          </div>
          <FieldError message={errors.password} />
        </div>
        <div>
          <label htmlFor="worker-confirm-password" className={labelClass}>
            Confirm password
          </label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss" />
            <input
              id="worker-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="off"
              required
              placeholder="Repeat password"
              className={inputClass}
              aria-invalid={Boolean(errors.confirmPassword)}
            />
          </div>
          <FieldError message={errors.confirmPassword} />
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-ink-soft">
        The worker signs in at <span className="font-mono">/maintenance/login</span> with this username and password.
      </p>
      <SubmitButton />
    </form>
  );
}
