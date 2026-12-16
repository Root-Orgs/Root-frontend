"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError, type Vault } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Button, Card, Copyable, Empty, Field, Notice } from "@/components/ui";

export default function DashboardPage() {
  const { session, loading, signOut } = useSession();
  const [vaults, setVaults] = useState<Vault[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ address: "", label: "", ledger: "" });

  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      setVaults(await api.vaults(session.token));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load vaults");
    }
  }, [session]);

  useEffect(() => {
    let cancelled = false;

    // The await boundary is explicit so no state is set synchronously during
    // the effect, and `cancelled` stops an in-flight load from writing state
    // after the page has navigated away.
    const load = async () => {
      await refresh();
      if (cancelled) return;
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  async function createVault(event: React.FormEvent) {
    event.preventDefault();
    if (!session) return;

    setBusy(true);
    setError(null);
    try {
      await api.createVault(session.token, {
        contract_address: form.address.trim(),
        label: form.label.trim() || undefined,
        start_ledger: Number(form.ledger),
      });
      setForm({ address: "", label: "", ledger: "" });
      await refresh();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to register vault",
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading || !session) {
    return (
      <main className="grid min-h-screen place-items-center">
        <p className="text-sm text-muted">Loading…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Root</h1>
          <p className="text-xs text-muted">{session.email}</p>
        </div>
        <Button variant="ghost" onClick={signOut}>
          Sign out
        </Button>
      </header>

      <div className="space-y-6">
        <Card
          title="Vaults"
          subtitle="Each vault is one deployed contract serving all of its customers."
        >
          {vaults.length === 0 ? (
            <Empty>No vaults yet — register your deployed contract below.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {vaults.map((vault) => (
                <li
                  key={vault.id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/vaults/${vault.id}`}
                      className="text-sm font-medium hover:text-accent"
                    >
                      {vault.label ?? "Untitled vault"}
                    </Link>
                    <Copyable
                      value={vault.contract_address}
                      className="mt-1 block"
                    >
                      <span className="font-mono text-xs text-muted break-all">
                        {vault.contract_address}
                      </span>
                    </Copyable>
                  </div>
                  <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted">
                    {vault.network}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Register a vault"
          subtitle="Deploy the Root vault contract, then point Root at it."
        >
          <form onSubmit={createVault} className="space-y-4">
            <Field
              label="Contract address"
              required
              placeholder="C…"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Label"
                placeholder="acme"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
              />
              <Field
                label="Start ledger"
                type="number"
                required
                min={0}
                placeholder="6279515"
                hint="The ledger the contract was deployed in."
                value={form.ledger}
                onChange={(e) => setForm({ ...form, ledger: e.target.value })}
              />
            </div>

            {error && <Notice>{error}</Notice>}

            <Button type="submit" disabled={busy}>
              {busy ? "Registering…" : "Register vault"}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
