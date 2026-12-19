"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";

import { deleteOwnAccountAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

function ConfirmDeleteButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" size="sm" disabled={pending}>
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
      ) : (
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
      )}
      {pending ? "Deleting..." : "Yes, delete my account"}
    </Button>
  );
}

export function DeleteAccountButton() {
  const [state, action] = useActionState(deleteOwnAccountAction, {});

  return (
    <details className="max-w-md">
      <summary className="inline-flex h-10 cursor-pointer list-none items-center justify-center gap-2 rounded-full bg-alert px-4 text-xs font-semibold text-paper transition-colors duration-150 hover:bg-[#8f3220] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
        Delete my account
      </summary>
      <form action={action} className="mt-3 space-y-3">
        <input type="hidden" name="confirm" value="delete" />
        <p className="flex items-start gap-2 text-[12px] leading-relaxed text-[#963a33]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>
            Are you sure? If you have no reports or other records, your account is permanently deleted. If you have
            complaint history, your account is deactivated and your records are kept for campus operations.
          </span>
        </p>
        {state.error ? (
          <p role="alert" className="text-[12px] font-medium text-[#963a33]">
            {state.error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <ConfirmDeleteButton />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={(event) => {
              const details = event.currentTarget.closest("details");
              if (details) details.open = false;
            }}
          >
            Cancel
          </Button>
        </div>
      </form>
    </details>
  );
}
