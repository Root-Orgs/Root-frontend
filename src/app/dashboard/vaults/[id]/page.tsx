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
  type Reconciliation,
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
import { PageHeading } from "@/components/PageHeading";

const REFRESH_MS = 5000;

const TABS = [
  "Overview",
  "Addresses",
  "Transactions",
  "Withdraw",
  "Webhooks",
] as const;
type Tab = (typeof TABS)[number];

export default function VaultPage() {
  const { session } = useSession();
  const params = useParams<{ id: string }>();
  const vaultId = params.id;

  const [tab, setTab] = useState<Tab>("Overview");
  const [vault, setVault] = useState<Vault | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [balances, setBalances] = useState<Balances | null>(null);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [recon, setRecon] = useState<Reconciliation | null>(null);
  const [deliveries, setDeliveries] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      const [v, c, b, d, w, r] = await Promise.all([
        api.vault(session.token, vaultId),
        api.customers(session.token, vaultId),
        api.balances(session.token, vaultId),
        api.deposits(session.token, vaultId, 50),
        api.webhooks(session.token, vaultId),
        // Reconciliation reads the chain, so it may fail independently of the
        // rest; a stale RPC must not blank the whole page.
        api.reconciliation(session.token, vaultId).catch(() => null),
      ]);
      setVault(v);
      setCustomers(c);
      setBalances(b);
      setDeposits(d);
      setWebhooks(w.webhooks);
      setDeliveries(w.deliveries);
      setRecon(r);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load vault");
    }
  }, [session, vaultId]);

  useEffect(() => {
    let cancelled = false;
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

  const sharedPrefix = useMemo(
    () => commonPrefixLength(customers.map((c) => c.deposit_address)),
    [customers],
  );

  const balanceByCustomer = useMemo(() => {
    const map = new Map<string, string>();
    balances?.customers.forEach((row) => map.set(row.customer_id, row.balance));
    return map;
  }, [balances]);

  if (!session) return null;

  const shared = { session, vaultId, refresh };

  return (
    <>
      <div className="mb-1">
        <Link href="/dashboard" className="text-xs text-muted hover:text-ink">
          ← Vaults
        </Link>
      </div>

      <PageHeading
        title={vault?.label ?? "Vault"}
        lead={vault?.contract_address}
      />

      {error && (
        <div className="mb-5">
          <Notice>{error}</Notice>
        </div>
      )}

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-line [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            className={`-mb-px whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm transition ${
              tab === name
                ? "border-accent font-medium text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <Overview
          vault={vault}
          balances={balances}
          customers={customers.length}
          deposits={deposits}
          recon={recon}
        />
      )}
      {tab === "Addresses" && (
        <Addresses
          {...shared}
          customers={customers}
          sharedPrefix={sharedPrefix}
          balanceByCustomer={balanceByCustomer}
          onError={setError}
        />
      )}
      {tab === "Transactions" && <Transactions deposits={deposits} />}
      {tab === "Withdraw" && <Withdraw vault={vault} balances={balances} />}
      {tab === "Webhooks" && (
        <Webhooks
          {...shared}
          webhooks={webhooks}
          deliveries={deliveries}
          onError={setError}
        />
      )}
    </>
  );
}

// ---------------------------------------------------------------- overview

function Overview({
  vault,
  balances,
  customers,
  deposits,
  recon,
}: {
  vault: Vault | null;
  balances: Balances | null;
  customers: number;
  deposits: Deposit[];
  recon: Reconciliation | null;
}) {
  const unattributed = deposits.filter((d) => d.customer_id === null).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label={`Credited (${balances?.asset ?? "native"})`}
          value={balances ? formatAmount(balances.vault_total) : "—"}
          hint="consolidated in one address"
        />
        <Stat
          label="Customers"
          value={customers.toLocaleString()}
          hint="each with a unique address"
        />
        <Stat
          label="Deposits"
          value={deposits.length.toLocaleString()}
          hint={
            unattributed > 0
              ? `${unattributed} unattributed`
              : "all attributed"
          }
        />
      </div>

      {recon && (
        <Card
          title="Reconciliation"
          subtitle="What Root credited, against what the contract actually holds."
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <Figure label="Credited" value={formatAmount(recon.credited)} />
            <Figure label="On chain" value={formatAmount(recon.on_chain)} />
            <Figure
              label="Drift"
              value={formatAmount(recon.drift)}
              tone={recon.in_sync ? "ok" : "warn"}
            />
          </div>
          <p
            className={`mt-4 text-xs leading-relaxed ${
              recon.in_sync ? "text-muted" : "text-amber-400"
            }`}
          >
            {recon.explanation}
          </p>
        </Card>
      )}

      <Card title="Contract">
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-xs text-muted">Address</dt>
            <dd className="mt-0.5">
              {vault && (
                <Copyable value={vault.contract_address}>
                  <span className="font-mono text-xs break-all">
                    {vault.contract_address}
                  </span>
                </Copyable>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Watching from ledger</dt>
            <dd className="mt-0.5 font-mono text-xs">
              {vault?.start_ledger.toLocaleString()}
            </dd>
          </div>
        </dl>

        {vault && (
          <a
            href={`https://stellar.expert/explorer/testnet/contract/${vault.contract_address}`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-block text-xs text-accent underline-offset-4 hover:underline"
          >
            View on stellar.expert →
          </a>
        )}
      </Card>
    </div>
  );
}

function Figure({
  label,
  value,
  tone = "plain",
}: {
  label: string;
  value: string;
  tone?: "plain" | "ok" | "warn";
}) {
  const colour =
    tone === "ok" ? "text-accent" : tone === "warn" ? "text-amber-400" : "text-ink";

  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 font-mono text-lg font-semibold ${colour}`}>{value}</p>
    </div>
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

// --------------------------------------------------------------- addresses

function Addresses({
  session,
  vaultId,
  refresh,
  customers,
  sharedPrefix,
  balanceByCustomer,
  onError,
}: {
  session: { token: string };
  vaultId: string;
  refresh: () => Promise<void>;
  customers: Customer[];
  sharedPrefix: number;
  balanceByCustomer: Map<string, string>;
  onError: (message: string) => void;
}) {
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.createCustomer(session.token, vaultId, reference.trim());
      setReference("");
      await refresh();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to create customer");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      title="Deposit addresses"
      subtitle={
        sharedPrefix > 0
          ? "Dimmed is the shared contract id; highlighted is the customer's mux id."
          : "Each customer gets a W… address derived from this one contract."
      }
    >
      <form onSubmit={add} className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <Field
            label="New customer reference"
            placeholder="alice"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={busy}>
          {busy ? "Issuing…" : "Issue address"}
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
                    {formatAmount(balanceByCustomer.get(customer.id) ?? "0")}
                  </span>
                </div>
                <Copyable value={customer.deposit_address} className="mt-1 block">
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
  );
}

// ------------------------------------------------------------ transactions

function Transactions({ deposits }: { deposits: Deposit[] }) {
  return (
    <Card
      title="Transactions"
      subtitle="Deposits detected on-chain and attributed by mux id."
    >
      {deposits.length === 0 ? (
        <Empty>No deposits detected yet.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-faint">
              <tr className="border-b border-line">
                <th className="pb-2 font-medium">When</th>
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
                  <td className="py-2 text-muted">
                    {new Date(deposit.closed_at).toLocaleString()}
                  </td>
                  <td className="py-2 font-mono text-muted">{deposit.ledger}</td>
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
  );
}

// ---------------------------------------------------------------- withdraw

function Withdraw({
  vault,
  balances,
}: {
  vault: Vault | null;
  balances: Balances | null;
}) {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");

  const stroops =
    amount && /^\d+(\.\d{1,7})?$/.test(amount)
      ? (() => {
          const [whole, fraction = ""] = amount.split(".");
          return `${whole}${fraction.padEnd(7, "0")}`.replace(/^0+(?=\d)/, "");
        })()
      : null;

  const command =
    vault && to && stroops
      ? `stellar contract invoke \\
  --id ${vault.contract_address} \\
  --source YOUR_ADMIN_KEY \\
  --network testnet \\
  --send=yes \\
  -- withdraw \\
  --token CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC \\
  --to ${to} \\
  --amount ${stroops}`
      : null;

  return (
    <div className="space-y-6">
      <Card title="Withdraw funds">
        <Notice kind="info">
          Root cannot move your money, by design. The vault&apos;s admin is
          <strong className="text-ink"> your </strong> address, and{" "}
          <code className="font-mono text-accent">withdraw</code> requires that
          key&apos;s signature — which Root does not hold. Build the call here
          and sign it yourself.
        </Notice>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label="Destination"
            placeholder="G… or W…"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            hint="A muxed destination is accepted."
          />
          <Field
            label="Amount"
            placeholder="4.2"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            hint={
              balances
                ? `Credited: ${formatAmount(balances.vault_total)}`
                : undefined
            }
          />
        </div>

        {command ? (
          <div className="mt-5">
            <p className="mb-2 text-xs text-muted">
              Run this with your admin key:
            </p>
            <pre className="overflow-x-auto rounded-lg border border-line bg-surface-2 p-4 text-[11px] leading-relaxed">
              <code className="font-mono text-ink">{command}</code>
            </pre>
            <div className="mt-2">
              <Copyable value={command}>
                <span className="text-xs text-accent">Copy command</span>
              </Copyable>
            </div>
          </div>
        ) : (
          <p className="mt-5 text-xs text-faint">
            Enter a destination and amount to generate the call.
          </p>
        )}
      </Card>

      <Card title="Not yet built">
        <p className="text-sm leading-relaxed text-muted">
          There is no payout API. Withdrawals happen by invoking the contract
          directly, which means Root&apos;s ledger does{" "}
          <strong className="text-ink">not</strong> decrement when you withdraw
          — the credited totals above count deposits only. Until a payout path
          and a reconciliation job exist, treat these figures as
          deposits-received rather than a live balance.
        </p>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- webhooks

function Webhooks({
  session,
  vaultId,
  refresh,
  webhooks,
  deliveries,
  onError,
}: {
  session: { token: string };
  vaultId: string;
  refresh: () => Promise<void>;
  webhooks: Webhook[];
  deliveries: Record<string, number>;
  onError: (message: string) => void;
}) {
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const created = await api.createWebhook(session.token, vaultId, url.trim());
      setSecret(created.secret);
      setUrl("");
      await refresh();
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to add webhook");
    } finally {
      setBusy(false);
    }
  }

  const summary = Object.entries(deliveries)
    .map(([status, count]) => `${count} ${status}`)
    .join(" · ");

  return (
    <Card
      title="Webhooks"
      subtitle={summary || "Signed with HMAC-SHA256 over the timestamp and body."}
    >
      <form onSubmit={add} className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <Field
            label="Endpoint URL"
            type="url"
            required
            placeholder="https://your.app/hooks"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={busy}>
          Add
        </Button>
      </form>

      {secret && (
        <div className="mb-4">
          <Notice kind="info">
            Signing secret — shown once, store it now:{" "}
            <code className="font-mono text-accent">{secret}</code>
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
  );
}
