"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, type ApiKey, type Vault } from "@/lib/api";
import { Button, Card, Copyable, Empty, Field, Notice } from "./ui";

/**
 * API key management.
 *
 * A fintech's backend cannot use a dashboard session — those come from a
 * password and expire in hours. These are the credentials their server
 * actually holds, so the panel is built around the two things that matter
 * operationally: seeing which keys are still in use, and killing one fast.
 */
export function ApiKeys({ token, vaults }: { token: string; vaults: Vault[] }) {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [name, setName] = useState("");
  // Least privilege by default. A credential form that defaults to the most
  // powerful option hands out write keys to anyone who accepts the defaults,
  // and the mistake is invisible until something is abused.
  const [scope, setScope] = useState<"read" | "write">("read");
  const [vaultId, setVaultId] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setKeys(await api.apiKeys(token));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load keys");
    }
  }, [token]);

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

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const created = await api.createApiKey(token, {
        name: name.trim() || undefined,
        scope,
        vault_id: vaultId || undefined,
      });
      setSecret(created.secret);
      setName("");
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create key");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(key: ApiKey) {
    const label = key.name ?? key.key_prefix;
    if (!window.confirm(`Revoke "${label}"? Any server using it stops working immediately.`)) {
      return;
    }

    try {
      await api.revokeApiKey(token, key.id);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to revoke key");
    }
  }

  const active = keys.filter((k) => !k.revoked_at);
  const revoked = keys.filter((k) => k.revoked_at);

  return (
    <Card
      title="API keys"
      subtitle="For your backend. Send as Authorization: Bearer rk_…"
    >
      <form onSubmit={create} className="mb-5 space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field
            label="Name"
            placeholder="payments-service"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">
              Scope
            </span>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as "read" | "write")}
              className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm outline-none focus:border-accent"
            >
              <option value="read">read — reporting only</option>
              <option value="write">write — can issue addresses</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">
              Vault
            </span>
            <select
              value={vaultId}
              onChange={(e) => setVaultId(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm outline-none focus:border-accent"
            >
              <option value="">All vaults</option>
              {vaults.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label ?? v.contract_address.slice(0, 12)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {scope === "write" && (
          <p className="text-xs text-amber-400">
            A write key can issue deposit addresses and register webhooks.
            Use read for anything that only reports.
          </p>
        )}

        {error && <Notice>{error}</Notice>}

        <Button type="submit" disabled={busy}>
          {busy ? "Creating…" : `Create ${scope} key`}
        </Button>
      </form>

      {secret && (
        <div className="mb-5 rounded-lg border border-accent/40 bg-accent-dim/40 px-4 py-3">
          <p className="text-xs font-medium text-accent">
            Copy this now — it is not shown again
          </p>
          <Copyable value={secret} className="mt-2 block">
            <span className="font-mono text-xs break-all text-ink">{secret}</span>
          </Copyable>
          <p className="mt-2 text-[11px] text-muted">
            Root stores only a hash of this key, so it cannot be recovered. If
            you lose it, revoke it and create another.
          </p>
        </div>
      )}

      {active.length === 0 && revoked.length === 0 ? (
        <Empty>No API keys yet.</Empty>
      ) : (
        <ul className="divide-y divide-line">
          {[...active, ...revoked].map((key) => (
            <li
              key={key.id}
              className={`flex items-center justify-between gap-4 py-3 ${
                key.revoked_at ? "opacity-45" : ""
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">
                    {key.name ?? "Unnamed key"}
                  </span>
                  <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted">
                    {key.scope}
                  </span>
                  {key.vault_id && (
                    <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted">
                      one vault
                    </span>
                  )}
                </div>
                <p className="mt-0.5 font-mono text-xs text-faint">
                  {key.key_prefix}…
                </p>
                <p className="mt-0.5 text-[11px] text-faint">
                  {key.revoked_at
                    ? `Revoked ${new Date(key.revoked_at).toLocaleDateString()}`
                    : key.last_used_at
                      ? `Last used ${new Date(key.last_used_at).toLocaleString()}`
                      : "Never used"}
                </p>
              </div>

              {!key.revoked_at && (
                <Button variant="ghost" onClick={() => revoke(key)}>
                  Revoke
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
