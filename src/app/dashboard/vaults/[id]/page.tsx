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
  type WithdrawalRow,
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
import { WithdrawForm } from "@/components/WithdrawForm";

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

  // Tab lives in the URL fragment so a view can be linked, reloaded and
  // navigated back to rather than resetting to Overview every time.
  const [tab, setTab] = useState<Tab>("Overview");

  useEffect(() => {
    const fromHash = () => {
      const name = decodeURIComponent(window.location.hash.replace("#", ""));
      const match = TABS.find((t) => t.toLowerCase() === name.toLowerCase());
      if (match) setTab(match);
    };

    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, []);

  const selectTab = useCallback((name: Tab) => {
    setTab(name);
    window.history.replaceState(null, "", `#${name.toLowerCase()}`);
  }, []);
  const [vault, setVault] = useState<Vault | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [balances, setBalances] = useState<Balances | null>(null);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [recon, setRecon] = useState<Reconciliation | null>(null);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [deliveries, setDeliveries] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      const [v, c, b, d, w, r, wd] = await Promise.all([
        api.vault(session.token, vaultId),
        api.customers(session.token, vaultId),
        api.balances(session.token, vaultId),
        api.deposits(session.token, vaultId, 50),
        api.webhooks(session.token, vaultId),
        // Reconciliation reads the chain, so it may fail independently of the
        // rest; a stale RPC must not blank the whole page.
        api.reconciliation(session.token, vaultId).catch(() => null),
        api.withdrawals(session.token, vaultId).catch(() => []),
      ]);
      setVault(v);
      setCustomers(c);
      setBalances(b);
      setDeposits(d);
      setWebhooks(w.webhooks);
      setDeliveries(w.deliveries);
      setRecon(r);
      setWithdrawals(wd);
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

  // How many deposits each customer has made, for the address table.
  const depositsByCustomer = useMemo(() => {
    const counts = new Map<string, number>();
    deposits.forEach((d) => {
      if (!d.customer_id) return;
      counts.set(d.customer_id, (counts.get(d.customer_id) ?? 0) + 1);
    });
    return counts;
  }, [deposits]);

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
            onClick={() => selectTab(name)}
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
          depositsByCustomer={depositsByCustomer}
          balances={balances}
          recon={recon}
          onError={setError}
        />
      )}
      {tab === "Transactions" && <Transactions deposits={deposits} />}
      {tab === "Withdraw" && (
        <Withdraw vault={vault} recon={recon} withdrawals={withdrawals} />
      )}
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
          {/* Show the arithmetic. Deposited against on-chain alone looks
              like a contradiction once anything has been withdrawn. */}
          <div className="grid gap-4 sm:grid-cols-4">
            <Figure label="Deposited" value={formatAmount(recon.credited)} />
            <Figure
              label="Withdrawn"
              value={`−${formatAmount(recon.withdrawn)}`}
            />
            <Figure label="Expected" value={formatAmount(recon.expected)} />
            <Figure
              label="On chain"
              value={formatAmount(recon.on_chain)}
              tone={recon.in_sync ? "ok" : "warn"}
            />
          </div>
          <p
            className={`mt-4 text-xs leading-relaxed ${
              recon.in_sync ? "text-muted" : "text-amber-400"
            }`}
          >
            {recon.in_sync
              ? recon.explanation
              : `Drift ${formatAmount(recon.drift)}. ${recon.explanation}`}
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
  depositsByCustomer,
  balances,
  recon,
  onError,
}: {
  session: { token: string };
  vaultId: string;
  refresh: () => Promise<void>;
  customers: Customer[];
  sharedPrefix: number;
  balanceByCustomer: Map<string, string>;
  depositsByCustomer: Map<string, number>;
  balances: Balances | null;
  recon: Reconciliation | null;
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

  const received = customers.reduce(
    (sum, c) => sum + BigInt(balanceByCustomer.get(c.id) ?? "0"),
    0n,
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Addresses issued"
          value={customers.length.toLocaleString()}
          hint="one contract behind all of them"
        />
        <Stat
          label="Received by customers"
          value={formatAmount(received.toString())}
          hint="sum of the table below"
        />
        <Stat
          label="Contract holds"
          value={recon ? formatAmount(recon.on_chain) : "—"}
          hint="read live from the chain"
        />
      </div>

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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-faint">
                <tr className="border-b border-line">
                  <th className="pb-2 font-medium">Customer</th>
                  <th className="pb-2 font-medium">Mux</th>
                  <th className="pb-2 font-medium">Deposit address</th>
                  <th className="pb-2 text-right font-medium">Deposits</th>
                  <th className="pb-2 pr-1 text-right font-medium">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {customers.map((customer) => {
                  const amount = balanceByCustomer.get(customer.id) ?? "0";
                  const count = depositsByCustomer.get(customer.id) ?? 0;

                  return (
                    <tr key={customer.id}>
                      <td className="py-2.5 pr-3 font-medium">
                        {customer.reference ?? `customer ${customer.mux_id}`}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-muted">
                        {customer.mux_id}
                      </td>
                      <td className="max-w-md py-2.5 pr-3">
                        <Copyable value={customer.deposit_address}>
                          <MuxedAddress
                            address={customer.deposit_address}
                            sharedPrefix={sharedPrefix}
                          />
                        </Copyable>
                      </td>
                      <td className="py-2.5 text-right font-mono text-muted">
                        {count}
                      </td>
                      <td
                        className={`py-2.5 pr-1 text-right font-mono ${
                          amount === "0" ? "text-faint" : "text-ink"
                        }`}
                      >
                        {formatAmount(amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-line">
                  <td className="pt-2.5 text-muted" colSpan={3}>
                    Total received
                  </td>
                  <td className="pt-2.5 text-right font-mono text-muted">
                    {balances ? "" : ""}
                  </td>
                  <td className="pt-2.5 pr-1 text-right font-mono font-semibold">
                    {formatAmount(received.toString())}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>

      <Card title="QR codes" subtitle="Hand these to customers directly.">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {customers.map((customer) => (
            <li
              key={customer.id}
              className="flex items-center gap-3 rounded-lg border border-line p-3"
            >
              <div className="shrink-0 rounded-lg bg-white p-1.5">
                <QRCodeSVG value={customer.deposit_address} size={56} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {customer.reference ?? `customer ${customer.mux_id}`}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-faint">
                  mux {customer.mux_id}
                </p>
                <p className="mt-0.5 font-mono text-xs">
                  {formatAmount(balanceByCustomer.get(customer.id) ?? "0")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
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
  recon,
  withdrawals,
}: {
  vault: Vault | null;
  recon: Reconciliation | null;
  withdrawals: WithdrawalRow[];
}) {
  return (
    <div className="space-y-6">
      <WithdrawForm vault={vault} recon={recon} />

      <Card title="Withdrawal history" subtitle="Read from the chain, not from this form.">
        {withdrawals.length === 0 ? (
          <Empty>Nothing withdrawn yet.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-faint">
                <tr className="border-b border-line">
                  <th className="pb-2 font-medium">When</th>
                  <th className="pb-2 font-medium">Ledger</th>
                  <th className="pb-2 font-medium">To</th>
                  <th className="pb-2 text-right font-medium">Amount</th>
                  <th className="pb-2 pl-4 font-medium">Tx</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {withdrawals.map((w) => (
                  <tr key={w.id}>
                    <td className="py-2 text-muted">
                      {new Date(w.closed_at).toLocaleString()}
                    </td>
                    <td className="py-2 font-mono text-muted">{w.ledger}</td>
                    <td className="py-2 font-mono text-muted">
                      {w.to_address.slice(0, 10)}…
                    </td>
                    <td className="py-2 text-right font-mono">
                      −{formatAmount(w.amount)}
                    </td>
                    <td className="py-2 pl-4">
                      <a
                        href={`https://stellar.expert/explorer/testnet/tx/${w.tx_hash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-faint hover:text-accent"
                      >
                        {w.tx_hash.slice(0, 10)}…
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
