"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { saveSession } from "@/lib/session";
import { Button, Field, Notice } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const session =
        mode === "login"
          ? await api.login(email, password)
          : await api.signup(email, password);

      saveSession(session);
      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Something went wrong.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Root</h1>
          <p className="mt-2 text-sm text-muted">
            One contract, a million deposit addresses.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="space-y-4 rounded-xl border border-line bg-surface p-6"
        >
          <div className="flex gap-1 rounded-lg border border-line p-1 text-sm">
            {(["login", "signup"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`flex-1 rounded-md px-3 py-1.5 capitalize transition ${
                  mode === m
                    ? "bg-surface-2 font-medium text-ink"
                    : "text-muted hover:text-ink"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <Field
            label="Email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Field
            label="Password"
            type="password"
            required
            minLength={mode === "signup" ? 10 : undefined}
            autoComplete={
              mode === "signup" ? "new-password" : "current-password"
            }
            placeholder="••••••••••"
            hint={mode === "signup" ? "At least 10 characters." : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <Notice>{error}</Notice>}

          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Working…" : mode === "login" ? "Sign in" : "Create account"}
          </Button>
        </form>
      </div>
    </main>
  );
}
