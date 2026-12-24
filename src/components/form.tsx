"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
import type { FormState } from "@/app/actions";

export function FormMessage({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="text-sm text-danger">{state.error}</p>;
  if (state.done) return <p role="status" className="text-sm">{state.done}</p>;
  return null;
}

/** A form for a server action that keeps what was typed when the action reports a problem. */
export function ActionForm({
  action, submit, className = "space-y-5", hideWhenDone = false, children,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submit: string;
  className?: string;
  hideWhenDone?: boolean;
  children: React.ReactNode;
}) {
  const [state, run, pending] = useActionState(action, {});
  if (hideWhenDone && state.done) return <FormMessage state={state} />;
  return (
    <form
      className={className}
      onSubmit={(event) => {
        // React clears a form after its action. Calling the action ourselves avoids that.
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => run(form));
      }}
    >
      {children}
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
        {pending ? "Please wait…" : submit}
      </button>
    </form>
  );
}

/** A button for a one-step action. With `confirm`, it asks once more before running. */
export function ActionButton({
  action, confirm, className, children,
}: {
  action: () => Promise<FormState>;
  confirm?: string;
  className: string;
  children: React.ReactNode;
}) {
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  const run = () => start(async () => setState((await action()) ?? {}));

  if (asking) {
    return (
      <div className="space-y-2">
        <p className="text-sm">{confirm}</p>
        <div className="flex gap-2">
          <button type="button" className={className} disabled={pending} onClick={run}>
            {pending ? "Please wait…" : "Yes, continue"}
          </button>
          <button type="button" className="btn-secondary" disabled={pending} onClick={() => setAsking(false)}>
            Cancel
          </button>
        </div>
        <FormMessage state={state} />
      </div>
    );
  }
  return (
    <div>
      <button type="button" className={className} disabled={pending} onClick={confirm ? () => setAsking(true) : run}>
        {children}
      </button>
      <FormMessage state={state} />
    </div>
  );
}
