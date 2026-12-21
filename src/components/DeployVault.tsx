"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import {
  connectWallet,
  detectWallet,
  isAccountAddress,
  type WalletState,
} from "@/lib/wallet";
import { Button, Card, Field, Notice } from "./ui";

/**
 * Creating a vault.
 *
 * The merchant never compiles or deploys anything: they supply a Stellar
 * address — ideally straight from their wallet — and Root deploys the
 * contract, paying the fee, with that address as the vault's admin.
 *
 * There is a deliberate escape hatch. Freighter may be missing, and an
 * operator may have deployed a vault already; both paths stay open so
 * onboarding never dead-ends on a browser extension.
 */
export function DeployVault({
  token,
  onCreated,
}: {
  token: string;
  onCreated: () => void | Promise<void>;
}) {
  const [wallet, setWallet] = useState<WalletState>({ status: "unavailable" });
  const [address, setAddress] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const detect = async () => {
      const state = await detectWallet();
      if (cancelled) return;
      setWallet(state);
      if (state.status === "connected") setAddress(state.address);
    };

    void detect();
    return () => {
      cancelled = true;
    };
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    const result = await connectWallet();

    if ("error" in result) {
      setError(result.error);
      return;
    }
    setWallet({ status: "connected", address: result.address });
    setAddress(result.address);
  }, []);

  async function deploy(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const admin = address.trim();
    if (!isAccountAddress(admin)) {
      setError("That is not a Stellar account address (it should start with G).");
      return;
    }

    setBusy(true);
    try {
      await api.deployVault(token, {
        admin_address: admin,
        label: label.trim() || undefined,
      });
      setLabel("");
      await onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Deployment failed");
    } finally {
      setBusy(false);
    }
  }

  const connected = wallet.status === "connected";

  return (
    <Card
      title="Create a vault"
      subtitle="Root deploys the contract and pays the fee. You stay its only admin."
    >
      <form onSubmit={deploy} className="space-y-4">
        {connected ? (
          <div className="rounded-lg border border-line bg-surface-2 px-3 py-2.5">
            <p className="text-xs text-muted">Wallet connected</p>
            <p className="mt-0.5 font-mono text-xs break-all text-accent">
              {address}
            </p>
            <p className="mt-1 text-[11px] text-faint">
              This address will control withdrawals from the vault.
            </p>
          </div>
        ) : wallet.status === "available" ? (
          <div className="space-y-2">
            <Button type="button" variant="ghost" onClick={connect}>
              Connect Freighter
            </Button>
            <p className="text-[11px] text-faint">
              Used only to read your address — you will not be asked to sign.
            </p>
          </div>
        ) : null}

        {(!connected || manual) && (
          <Field
            label={connected ? "Admin address (override)" : "Your Stellar address"}
            required
            placeholder="G…"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            hint={
              wallet.status === "unavailable"
                ? "Freighter not detected — paste the address that should control this vault."
                : undefined
            }
          />
        )}

        {connected && !manual && (
          <button
            type="button"
            onClick={() => setManual(true)}
            className="text-[11px] text-faint underline hover:text-muted"
          >
            Use a different address
          </button>
        )}

        <Field
          label="Label"
          placeholder="acme"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />

        {error && <Notice>{error}</Notice>}

        <Button type="submit" disabled={busy || !address.trim()}>
          {busy ? "Deploying…" : "Deploy my vault"}
        </Button>

        <p className="text-[11px] text-faint">
          Deploying takes a few seconds. Root signs the deployment transaction
          but is never the vault&apos;s admin, so it cannot move your funds.
        </p>
      </form>
    </Card>
  );
}
