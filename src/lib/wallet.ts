"use client";

/**
 * Freighter is used only to *read* the merchant's address.
 *
 * Nothing here signs anything: Root deploys the vault server-side and pays
 * the fee, and the address we read becomes the contract's admin. So the
 * wallet is a convenience for filling one field correctly, never a custody
 * dependency — which is why every path below degrades to manual entry rather
 * than blocking the flow.
 */

import {
  getAddress,
  isConnected,
  requestAccess,
} from "@stellar/freighter-api";

export type WalletState =
  | { status: "unavailable" }
  | { status: "available" }
  | { status: "connected"; address: string };

/** A Stellar account address: 56 chars, starts with G. */
export function isAccountAddress(value: string): boolean {
  return /^G[A-Z2-7]{55}$/.test(value.trim());
}

export async function detectWallet(): Promise<WalletState> {
  try {
    const connected = await isConnected();
    if (!connected.isConnected) return { status: "unavailable" };

    // Already authorised? Read the address without prompting.
    const existing = await getAddress();
    if (!existing.error && existing.address) {
      return { status: "connected", address: existing.address };
    }
    return { status: "available" };
  } catch {
    // Extension missing or throwing — manual entry still works.
    return { status: "unavailable" };
  }
}

export async function connectWallet(): Promise<
  { address: string } | { error: string }
> {
  try {
    const result = await requestAccess();
    if (result.error) return { error: String(result.error) };

    if (!isAccountAddress(result.address)) {
      return { error: `Freighter returned an unexpected address: ${result.address}` };
    }
    return { address: result.address };
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Could not reach the Freighter extension",
    };
  }
}
