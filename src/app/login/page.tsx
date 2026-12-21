"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { saveSession } from "@/lib/session";
import { Button, Divider, Field, Notice } from "@/components/ui";
import { AuthArt } from "@/components/AuthArt";
import { RootMark } from "@/components/RootLogo";
import {
  ChevronLeftIcon,
  EyeIcon,
  LockIcon,
  MailIcon,
} from "@/components/Icons";

type Mode = "login" | "signup";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signingUp = mode === "signup";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const session = signingUp
        ? await api.signup(email, password)
        : await api.login(email, password);

      saveSession(session);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function switchTo(next: Mode) {
    setMode(next);
    setError(null);
  }

  return (
    <div className="flex min-h-screen">
      {/* ---------------------------------------------------------- form */}
      <div className="relative flex w-full flex-col px-6 py-6 lg:w-[46%] lg:px-14">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm text-muted transition hover:text-ink"
        >
          <ChevronLeftIcon />
          Home
        </Link>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">
            <div className="mb-9 flex items-center justify-center gap-2.5">
              <RootMark className="text-accent" />
              <span className="text-lg font-semibold tracking-tight">Root</span>
            </div>

            <div className="mb-7 text-center">
              <h1 className="text-2xl font-semibold tracking-tight">
                {signingUp ? "Create your account" : "Sign in"}
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                {signingUp
                  ? "Start accepting Stellar deposits in minutes."
                  : "Enter your details to jump back into your account."}
              </p>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <Field
                label="Email address"
                type="email"
                required
                autoComplete="email"
                placeholder="you@company.com"
                icon={<MailIcon />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <Field
                label="Password"
                type={reveal ? "text" : "password"}
                required
                minLength={signingUp ? 10 : undefined}
                autoComplete={signingUp ? "new-password" : "current-password"}
                placeholder="••••••••••"
                icon={<LockIcon />}
                hint={signingUp ? "At least 10 characters." : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                trailing={
                  <button
                    type="button"
                    onClick={() => setReveal((v) => !v)}
                    aria-label={reveal ? "Hide password" : "Show password"}
                    className="rounded p-1.5 text-faint transition hover:text-ink"
                  >
                    <EyeIcon off={reveal} />
                  </button>
                }
              />

              {error && <Notice>{error}</Notice>}

              <Button type="submit" disabled={busy} className="w-full">
                {busy ? "Working…" : "Continue"}
              </Button>
            </form>

            <div className="my-6">
              <Divider>OR</Divider>
            </div>

            <p className="text-center text-sm text-muted">
              {signingUp ? "Already have an account?" : "New to Root?"}{" "}
              <button
                type="button"
                onClick={() => switchTo(signingUp ? "login" : "signup")}
                className="font-semibold text-ink underline-offset-4 hover:underline"
              >
                {signingUp ? "Sign in" : "Create a new account"}
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------- showcase */}
      <aside className="relative hidden overflow-hidden border-l border-line bg-surface lg:flex lg:w-[54%] lg:flex-col">
        <AuthArt />

        <div className="relative flex items-center justify-end p-6">
          <button
            type="button"
            onClick={() => switchTo(signingUp ? "login" : "signup")}
            className="rounded-full border border-line bg-bg/60 px-4 py-2 text-sm font-medium backdrop-blur transition hover:bg-surface-2"
          >
            {signingUp ? "Sign in" : "Create a new account"}
          </button>
        </div>

        <div className="relative mt-auto px-14 pb-20 text-center">
          <span className="inline-block rounded bg-surface-2 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-muted">
            Deposit infrastructure
          </span>

          <h2 className="mx-auto mt-5 max-w-lg text-balance text-2xl font-semibold leading-snug">
            <span className="text-muted">One contract.</span>{" "}
            <span className="text-accent">A million deposit addresses</span>{" "}
            <span className="text-muted">for fintechs</span>
          </h2>

          <p className="mx-auto mt-4 max-w-lg text-pretty text-sm leading-relaxed text-muted">
            Give every customer their own Stellar deposit address, and know who
            paid without an account per customer, an XLM reserve, a sweep
            transaction, or a memo the sender has to remember.
          </p>
        </div>
      </aside>
    </div>
  );
}
