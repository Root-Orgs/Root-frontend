"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError, type Vault } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Card, Copyable, Empty, Notice } from "@/components/ui";
import { DeployVault } from "@/components/DeployVault";
import { PageHeading } from "@/components/PageHeading";

export default function VaultsPage() {
  const { session } = useSession();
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
    const load = async () => {
      await refresh();
      if (cancelled) return;
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  if (!session) return null;

  return (
    <>
      <PageHeading
        title="Vaults"
        lead="One deployed contract per vault, serving all of its customers."
      />

      {error && (
        <div className="mb-5">
          <Notice>{error}</Notice>
        </div>
      )}

      <div className="space-y-6">
        <Card>
          {vaults.length === 0 ? (
            <Empty>No vaults yet — create one below.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {vaults.map((vault) => (
                <li key={vault.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <Link
                        href={`/dashboard/vaults/${vault.id}`}
                        className="text-sm font-semibold hover:text-accent"
                      >
                        {vault.label ?? "Untitled vault"}
                      </Link>
                      <Copyable value={vault.contract_address} className="mt-1 block">
                        <span className="font-mono text-xs break-all text-muted">
                          {vault.contract_address}
                        </span>
                      </Copyable>
                      <p className="mt-1.5 text-[11px] text-faint">
                        Watching from ledger {vault.start_ledger.toLocaleString()}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full border border-line px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted">
                        {vault.network}
                      </span>
                      <Link
                        href={`/dashboard/vaults/${vault.id}`}
                        className="rounded-full border border-line px-3 py-1.5 text-xs font-medium transition hover:bg-surface-2"
                      >
                        Open
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <DeployVault token={session.token} onCreated={refresh} />
      </div>
    </>
  );
}
