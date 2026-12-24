"use client";

import { useCallback, useEffect, useState } from "react";
import { formatAmount, type Reconciliation, type Vault } from "@/lib/api";
import { connectWallet, detectWallet, type WalletState } from "@/lib/wallet";
import { toStroops, withdraw, type WithdrawResult } from "@/lib/withdraw";
import { Button, Card, Copyable, Field, Notice } from "./ui";

/**
 * Withdraw funds from a vault.
 *
 * The merchant's wallet signs; Root is not in the path and holds no key that
 * could. Root's ledger still ends up right because the ingest worker sees the
 * resulting transfer on-chain and records it — this form does not report back.
 */
export function WithdrawForm({
  vault,
  recon,
}: {
  vault: Vault | null;
  recon: Reconciliation | null;
}) {
  const [wallet, setWallet] = useState<WalletState>({ status: "unavailable" });
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WithdrawResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    const detect = async () => {
      const state = await detectWallet();
      if (!cancelled) setWallet(state);
    };
    void detect();
    return () => {
      cancelled = true;
    };
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    const outcome = await connectWallet();

    if ("error" in outcome) {
      setError(outcome.error);
      return;
    }
    setWallet({ status: "connected", address: outcome.address });
    if (!to) setTo(outcome.address);
  }, [to]);

  const available = recon ? BigInt(recon.expected) : null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (wallet.status !== "connected" || !vault || !recon) return;

    setError(null);
    setResult(null);

    // Check before asking anyone to sign: a wallet prompt for a transaction
    // that cannot succeed is worse than an error message.
    let stroops: bigint;
    try {
      stroops = toStroops(amount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid amount");
      return;
    }

    if (stroops <= 0n) {
      setError("Amount must be greater than zero.");
      return;
    }
    if (available !== null && stroops > available) {
      setError(
        `That is more than the vault holds (${formatAmount(recon.expected)}).`,
      );
      return;
    }

    setBusy(true);
    try {
      const outcome = await withdraw({
        vaultContract: vault.contract_address,
        token: recon.token,
        to: to.trim(),
        amount,
        source: wallet.address,
      });
      setResult(outcome);
      setAmount("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Withdrawal failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      title="Withdraw"
      subtitle="Signed by your wallet. Root holds no key that can move these funds."
    >
      {wallet.status !== "connected" ? (
        <div className="space-y-3">
          <Notice kind="info">
            Withdrawing needs the vault admin&apos;s signature. Connect the
            wallet holding that key.
          </Notice>
          {wallet.status === "available" ? (
            <Button type="button" variant="ghost" onClick={connect}>
              Connect Freighter
            </Button>
          ) : (
            <p className="text-xs text-faint">
              Freighter was not detected. Install it, or withdraw by invoking{" "}
              <code className="font-mono">withdraw</code> on the contract with
              your own tooling.
            </p>
          )}
          {error && <Notice>{error}</Notice>}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="rounded-lg border border-line bg-surface-2 px-3 py-2.5">
            <p className="text-xs text-muted">Signing with</p>
            <p className="mt-0.5 font-mono text-xs break-all text-accent">
              {wallet.address}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Destination"
              required
              placeholder="G…, M…, C… or W…"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              hint="Muxed destinations are accepted."
            />
            <Field
              label="Amount"
              required
              placeholder="0.5"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              hint={
                recon
                  ? `Available: ${formatAmount(recon.expected)} ${recon.asset}`
                  : undefined
              }
            />
          </div>

          {error && <Notice>{error}</Notice>}

          {result && (
            <Notice kind="info">
              Withdrawn in ledger {result.ledger}.{" "}
              <a
                href={`https://stellar.expert/explorer/testnet/tx/${result.hash}`}
                target="_blank"
                rel="noreferrer"
                className="text-accent underline underline-offset-4"
              >
                View transaction
              </a>
              . Root will record it within a few seconds, once the worker sees
              it on-chain.
            </Notice>
          )}

          <Button type="submit" disabled={busy || !to.trim() || !amount.trim()}>
            {busy ? "Waiting for signature…" : "Withdraw"}
          </Button>

          <p className="text-[11px] leading-relaxed text-faint">
            Your wallet will ask you to approve this. If the connected key is
            not the vault&apos;s admin, the network refuses it — Root does not
            need to check.
          </p>
        </form>
      )}

      {vault && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-[11px] text-faint">Vault contract</p>
          <Copyable value={vault.contract_address} className="mt-1 block">
            <span className="font-mono text-[11px] break-all text-muted">
              {vault.contract_address}
            </span>
          </Copyable>
        </div>
      )}
    </Card>
  );
}
