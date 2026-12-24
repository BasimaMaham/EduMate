"use client";

import { KeyRound, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Signing in happens in the browser so that Supabase rate limits apply per student, not per server. */
export function LoginForm({ domains, next }: { domains: string[]; next: string }) {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const domainText = domains.map((domain) => `@${domain}`).join(" or ");

  async function sendCode() {
    const address = email.trim().toLowerCase();
    if (!domains.some((domain) => address.endsWith(`@${domain}`) && address.length > domain.length + 1)) {
      setMessage({ text: `Use your FCCU email, ending in ${domainText}.`, error: true });
      return;
    }
    setBusy(true);
    setMessage(null);
    const { error } = await createClient().auth.signInWithOtp({ email: address });
    setBusy(false);
    if (!error) {
      setSentTo(address);
      setMessage({ text: "Code sent. It can take a minute to arrive, so check your spam folder too.", error: false });
    } else if (error.status === 429) {
      setMessage({ text: "Too many codes requested. Wait a minute and try again.", error: true });
    } else {
      setMessage({ text: "We could not send the code. Check your connection and try again.", error: true });
    }
  }

  async function verifyCode() {
    setBusy(true);
    setMessage(null);
    const { error } = await createClient().auth.verifyOtp({ email: sentTo!, token: code.trim(), type: "email" });
    if (error) {
      setBusy(false);
      const text =
        error.status === 429
          ? "Too many tries. Wait a few minutes and try again."
          : "That code is wrong or has expired. Try again, or ask for a new one.";
      setMessage({ text, error: true });
      return;
    }
    // A full page load makes the server see the new session.
    window.location.assign(next);
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        void (sentTo ? verifyCode() : sendCode());
      }}
    >
      {sentTo ? (
        <div>
          <p className="mb-4 text-sm text-muted">
            We sent a 6-digit code to <strong className="break-all text-foreground">{sentTo}</strong>
          </p>
          <label htmlFor="code" className="label">Sign-in code</label>
          <div className="relative">
            <KeyRound aria-hidden className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
            <input
              id="code" key="code" className="field pl-10 text-lg tracking-[0.4em]" inputMode="numeric"
              autoComplete="one-time-code" pattern="\s*[0-9]{6}\s*" title="The 6 digits from the email"
              required autoFocus value={code} onChange={(event) => setCode(event.target.value)}
            />
          </div>
        </div>
      ) : (
        <div>
          <label htmlFor="email" className="label">FCCU email</label>
          <div className="relative">
            <Mail aria-hidden className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
            <input
              id="email" key="email" type="email" className="field pl-10" autoComplete="email" required
              placeholder={`rollnumber@${domains[0]}`} value={email} onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <p className="mt-2 text-sm text-muted">Other students never see your email or roll number.</p>
        </div>
      )}

      <p role={message?.error ? "alert" : "status"} className={`text-sm ${message?.error ? "text-danger" : "text-muted"}`}>
        {message?.text}
      </p>

      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Please wait…" : sentTo ? "Sign in" : "Email me a code"}
      </button>

      {sentTo ? (
        <div className="flex justify-between text-sm">
          <button
            type="button" className="text-link" disabled={busy}
            onClick={() => { setSentTo(null); setCode(""); setMessage(null); }}
          >
            Use another email
          </button>
          <button type="button" className="text-link" disabled={busy} onClick={() => void sendCode()}>
            Send a new code
          </button>
        </div>
      ) : (
        <p className="text-center text-sm text-muted">
          <Link href="/terms" className="text-link">Terms</Link> and{" "}
          <Link href="/privacy" className="text-link">Privacy</Link>
        </p>
      )}
    </form>
  );
}
