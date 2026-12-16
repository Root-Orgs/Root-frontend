"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  api,
  ApiError,
  commonPrefixLength,
  formatAmount,
  type Balances,
  type Customer,
  type Deposit,
  type Vault,
  type Webhook,
} from "@/lib/api";
import { useSession } from "@/lib/session";
import {
  Button,
  Card,
  Copyable,
  Empty,
  Field,
  MuxedAddress,
  Notice,
} from "@/components/ui";

/** How often to re-poll while the page is open. */
const REFRESH_MS = 5000;

export default function VaultPage() {
  const { session, loading } = useSession();
  const params = useParams<{ id: string }>();
  const vaultId = params.id;

  const [vault, setVault] = useState<Vault | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [balances, setBalances] = useState<Balances | null>(null);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [deliveries, setDeliveries] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);

  const [reference, setReference] = useState("");
  const [hookUrl, setHookUrl] = useState("");
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      const [v, c, b, d, w] = await Promise.all([
        api.vault(session.token, vaultId),
        api.customers(session.token, vaultId),
        api.balances(session.token, vaultId),
        api.deposits(session.token, vaultId, 25),
        api.webhooks(session.token, vaultId),
      ]);
      setVault(v);
      setCustomers(c);
      setBalances(b);
      setDeposits(d);
      setWebhooks(w.webhooks);
      setDeliveries(w.deliveries);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load vault");
    }
  }, [session, vaultId]);

  useEffect(() => {
    let cancelled = false;

    // The await boundary is explicit so no state is set synchronously during
    // the effect, and `cancelled` stops an in-flight poll from writing state
    // after the page has navigated away.
    const poll = async () => {
      await refresh();
      if (cancelled) return;
    };

    void poll();
    const timer = setInterval(() => void poll(), REFRESH_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [refresh]);

  // Every deposit address from one vault shares the contract-id prefix and
  // differs only in the mux-id tail. Computing it once lets the list show
  // that structure instead of a wall of indistinguishable base32.
  const sharedPrefix = useMemo(
    () => commonPrefixLength(customers.map((c) => c.deposit_address)),
    [customers],
  );

  const balanceByCustomer = useMemo(() => {
    const map = new Map<string, string>();
    balances?.customers.forEach((row) => map.set(row.customer_id, row.balance));
    return map;
  }, [balances]);

  async function addCustomer(event: React.FormEvent) {
    event.preventDefault();
    if (!session) return;

    setBusy(true);
    try {
      await api.createCustomer(session.token, vaultId, reference.trim());
      setReference("");
      await refresh();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to create customer",
      );
    } finally {
      setBusy(false);
    }
  }

  async function addWebhook(event: React.FormEvent) {
    event.preventDefault();
    if (!session) return;

    setBusy(true);
    try {
      const created = await api.createWebhook(
        session.token,
        vaultId,
        hookUrl.trim(),
      );
      setNewSecret(created.secret);
      setHookUrl("");
      await refresh();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to add webhook",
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
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8">
        <Link href="/dashboard" className="text-xs text-muted hover:text-ink">
          ← Vaults
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">
          {vault?.label ?? "Vault"}
        </h1>
        {vault && (
          <Copyable value={vault.contract_address} className="mt-1 block">
            <span className="font-mono text-xs text-muted break-all">
              {vault.contract_address}
            </span>
          </Copyable>
        )}
      </header>

      {error && (
        <div className="mb-6">
          <Notice>{error}</Notice>
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat
          label="Customers"
          value={customers.length.toLocaleString()}
          hint="each with a unique address"
        />
        <Stat
          label="On-chain accounts"
          value="1"
          hint="regardless of customer count"
        />
        <Stat
          label={`Credited (${balances?.asset ?? "native"})`}
          value={balances ? formatAmount(balances.vault_total) : "—"}
          hint="consolidated in one address"
        />
      </div>

      <div className="space-y-6">
        <Card
          title="Deposit addresses"
          subtitle={
            sharedPrefix > 0
              ? "Dimmed text is the shared contract id; highlighted is the customer's mux id."
              : "Each customer gets a W… address derived from this one contract."
          }
        >
          <form onSubmit={addCustomer} className="mb-5 flex items-end gap-3">
            <div className="flex-1">
              <Field
                label="New customer reference"
                placeholder="alice"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={busy}>
              Issue address
            </Button>
          </form>

          {customers.length === 0 ? (
            <Empty>No customers yet.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {customers.map((customer) => (
                <li key={customer.id} className="flex gap-4 py-4">
                  <div className="shrink-0 rounded-lg bg-white p-1.5">
                    <QRCodeSVG value={customer.deposit_address} size={64} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-medium">
                        {customer.reference ?? `customer ${customer.mux_id}`}
                      </span>
                      <span className="shrink-0 font-mono text-xs text-muted">
                        {formatAmount(
                          balanceByCustomer.get(customer.id) ?? "0",
                        )}
                      </span>
                    </div>
                    <Copyable
                      value={customer.deposit_address}
                      className="mt-1 block"
                    >
                      <MuxedAddress
                        address={customer.deposit_address}
                        sharedPrefix={sharedPrefix}
                      />
                    </Copyable>
                    <span className="mt-1 block text-[10px] uppercase tracking-wide text-faint">
                      mux id {customer.mux_id}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Deposits"
          subtitle="Detected on-chain and attributed by mux id."
        >
          {deposits.length === 0 ? (
            <Empty>No deposits detected yet.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-faint">
                  <tr className="border-b border-line">
                    <th className="pb-2 font-medium">Ledger</th>
                    <th className="pb-2 font-medium">Customer</th>
                    <th className="pb-2 font-medium">Asset</th>
                    <th className="pb-2 text-right font-medium">Amount</th>
                    <th className="pb-2 pl-4 font-medium">Tx</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {deposits.map((deposit) => (
                    <tr key={deposit.id}>
                      <td className="py-2 font-mono text-muted">
                        {deposit.ledger}
                      </td>
                      <td className="py-2">
                        {deposit.mux_id === null ? (
                          <span className="text-faint">direct to vault</span>
                        ) : deposit.customer_id === null ? (
                          <span
                            className="text-amber-400"
                            title="Paid to a mux id this vault never issued"
                          >
                            mux {deposit.mux_id} (unknown)
                          </span>
                        ) : (
                          <span>mux {deposit.mux_id}</span>
                        )}
                      </td>
                      <td className="py-2 text-muted">{deposit.asset}</td>
                      <td className="py-2 text-right font-mono">
                        {formatAmount(deposit.amount)}
                      </td>
                      <td className="py-2 pl-4">
                        <a
                          href={`https://stellar.expert/explorer/testnet/tx/${deposit.tx_hash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-faint hover:text-accent"
                        >
                          {deposit.tx_hash.slice(0, 10)}…
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card
          title="Webhooks"
          subtitle={
            Object.keys(deliveries).length > 0
              ? Object.entries(deliveries)
                  .map(([status, count]) => `${count} ${status}`)
                  .join(" · ")
              : "Signed with HMAC-SHA256 over the timestamp and body."
          }
        >
          <form onSubmit={addWebhook} className="mb-5 flex items-end gap-3">
            <div className="flex-1">
              <Field
                label="Endpoint URL"
                type="url"
                required
                placeholder="https://your.app/hooks"
                value={hookUrl}
                onChange={(e) => setHookUrl(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={busy}>
              Add
            </Button>
          </form>

          {newSecret && (
            <div className="mb-4">
              <Notice kind="info">
                Signing secret — shown once, store it now:{" "}
                <code className="font-mono text-accent">{newSecret}</code>
              </Notice>
            </div>
          )}

          {webhooks.length === 0 ? (
            <Empty>No endpoints registered.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {webhooks.map((hook) => (
                <li
                  key={hook.id}
                  className="flex items-center justify-between gap-4 py-2.5 text-xs"
                >
                  <span className="font-mono break-all">{hook.url}</span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide ${
                      hook.active
                        ? "bg-accent-dim text-accent"
                        : "border border-line text-faint"
                    }`}
                  >
                    {hook.active ? "active" : "paused"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface px-5 py-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold">{value}</p>
      <p className="mt-0.5 text-[11px] text-faint">{hint}</p>
    </div>
  );
}
