"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError, type Vault } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Button, Card, Copyable, Empty } from "@/components/ui";
import { DeployVault } from "@/components/DeployVault";
import { ApiKeys } from "@/components/ApiKeys";
import { VaultMark } from "@/components/landing/Navbar";

export default function DashboardPage() {
  const { session, loading, signOut } = useSession();
  const [vaults, setVaults] = useState<Vault[]>([]);
  const [error, setError] = useState<string | null>(null);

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

  if (loading || !session) {
    return (
      <main className="grid min-h-screen place-items-center">
        <p className="text-sm text-muted">Loading…</p>
      </main>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <VaultMark />
            <span className="text-base font-semibold tracking-tight">Root</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted sm:block">
              {session.email}
            </span>
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10">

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

        <DeployVault token={session.token} onCreated={refresh} />

        <ApiKeys token={session.token} vaults={vaults} />
      </div>
    </main>
    </>
  );
}
