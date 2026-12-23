"use client";

import { useEffect, useState } from "react";
import { Cloud, CloudOff, RefreshCw } from "lucide-react";

import { useProgressSync } from "@/components/progress-sync-provider";
import { summarizeMastery, useProgress } from "@/lib/progress";

const SIGN_IN_COOLDOWN_SECONDS = 60;

export function ProgressSyncPanel() {
  const sync = useProgressSync();
  const progress = useProgress();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  // Every word with a progress record, Level 1 and Level 2 alike.
  const summary = summarizeMastery(progress, Object.keys(progress.words));
  const practiced = summary.learning + summary.familiar + summary.mastered;
  const cooldownRemaining = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  const emailReady = email.trim().length > 0;
  const signInDisabled = sync.status === "syncing" || !emailReady || cooldownRemaining > 0;
  const codeReady = code.trim().length >= 6;

  useEffect(() => {
    if (!cooldownUntil) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [cooldownUntil]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signInDisabled) return;
    setSent(false);
    try {
      await sync.signIn(email.trim());
      setSent(true);
      setCooldownUntil(Date.now() + SIGN_IN_COOLDOWN_SECONDS * 1000);
    } catch {
      setSent(false);
    }
  }

  async function submitCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!codeReady || verifying) return;
    setVerifying(true);
    try {
      await sync.verifyCode(email.trim(), code.trim());
      setCode("");
    } catch {
      // Error surfaced via sync.error.
    } finally {
      setVerifying(false);
    }
  }

  return (
    <section className="surface p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <div className="rounded-[10px] bg-primary/10 p-3 text-primary">
          {sync.configured ? <Cloud className="h-6 w-6" /> : <CloudOff className="h-6 w-6" />}
        </div>
        <div>
          <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
            Progress sync
          </p>
          <h1 className="mt-1 page-title">
            Use the same progress on your phone
          </h1>
          <p className="mt-2 text-sm leading-6 text-foreground-soft">
            Arabic AMAR still works in guest mode. Sign in only if you want your
            browser progress copied through Supabase so another device can pick it up.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Practiced words" value={practiced} />
        <Stat label="Mastered" value={summary.mastered} />
        <Stat label="Today" value={`${progress.daily.today.cardsSeen}/${progress.daily.goalCards}`} />
      </div>

      {!sync.configured ? (
        <div className="mt-6 tile p-4 text-sm text-muted-foreground">
          Sync is not configured on this deployment yet. Add
          <code className="mx-1 break-all rounded bg-muted px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code>
          and
          <code className="mx-1 break-all rounded bg-muted px-1.5 py-0.5">
            NEXT_PUBLIC_SUPABASE_ANON_KEY
          </code>
          to enable optional account sync.
        </div>
      ) : sync.user ? (
        <div className="mt-6 rounded-[10px] border border-success/30 bg-success/10 p-4">
          <p className="text-sm font-semibold">Signed in as {sync.user.email}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Status: {sync.status === "syncing" ? "Syncing…" : sync.status}
          </p>
          {sync.error ? <p className="mt-2 text-sm text-danger">{sync.error}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => sync.syncNow()}
              className="btn btn-primary btn-sm"
            >
              <RefreshCw className="h-4 w-4" />
              Sync now
            </button>
            <button
              type="button"
              onClick={() => sync.signOut()}
              className="btn btn-secondary btn-sm"
            >
              Sign out
            </button>
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            Signing out puts your progress away on this device. Sign in again to get it back.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 tile p-4">
          <label className="text-sm font-semibold" htmlFor="sync-email">
            Email address
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="sync-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="input min-w-0 flex-1"
            />
            <button
              type="submit"
              disabled={signInDisabled}
              className="btn btn-primary btn-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sync.status === "syncing"
                ? "Sending…"
                : cooldownRemaining > 0
                  ? `Try again in ${cooldownRemaining}s`
                  : "Send sign-in link"}
            </button>
          </div>
          {sent ? (
            <p className="mt-3 text-sm text-success">
              Check your email, then open the sign-in link on this device — or enter
              the code from the email below (best for the home-screen app, where
              email links open in the browser instead).
            </p>
          ) : null}
          {sync.error ? <p className="mt-3 text-sm text-danger">{sync.error}</p> : null}
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            No password needed. Anything you practised here before signing in joins
            your account. If someone else was signed in on this device, their
            progress is put away and stays theirs.
          </p>
        </form>
      )}

      {sync.configured && !sync.user && sent ? (
        <form
          onSubmit={submitCode}
          className="mt-3 tile p-4"
        >
          <label className="text-sm font-semibold" htmlFor="sync-code">
            Sign-in code from the email
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="sync-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="123456"
              className="input min-w-0 flex-1 tracking-widest"
            />
            <button
              type="submit"
              disabled={!codeReady || verifying}
              className="btn btn-primary btn-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              {verifying ? "Verifying…" : "Verify code"}
            </button>
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            Entering the code signs you in right here, without leaving the app.
          </p>
        </form>
      ) : null}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="tile p-4">
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
