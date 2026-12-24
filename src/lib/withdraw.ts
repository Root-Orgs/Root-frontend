"use client";

/**
 * Withdrawing from a vault.
 *
 * Root cannot do this. The vault's admin is the merchant's own address and
 * `withdraw` requires that key's signature, which Root does not hold — so the
 * transaction is built here, signed by the merchant's wallet, and submitted
 * straight to the network. Root never sees the key and is not in the path.
 *
 * Root's ledger still ends up correct: the ingest worker sees the resulting
 * transfer on-chain and records it as a withdrawal, so nothing here has to
 * report back.
 */

import {
  Address,
  BASE_FEE,
  Contract,
  nativeToScVal,
  rpc,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { signTransaction } from "@stellar/freighter-api";

export const RPC_URL =
  process.env.NEXT_PUBLIC_SOROBAN_RPC_URL ??
  "https://soroban-testnet.stellar.org";

export const NETWORK_PASSPHRASE =
  process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE ??
  "Test SDF Network ; September 2015";

/** Stellar amounts carry 7 decimals; this never goes through a float. */
export function toStroops(amount: string): bigint {
  const trimmed = amount.trim();
  if (!/^\d+(\.\d{1,7})?$/.test(trimmed)) {
    throw new Error("Amount must be a number with at most 7 decimal places.");
  }

  const [whole, fraction = ""] = trimmed.split(".");
  return BigInt(whole + fraction.padEnd(7, "0"));
}

/**
 * The destination may be an account (G…), a muxed account (M…), a contract
 * (C…) or a muxed contract (W…) — the contract takes a `MuxedAddress`, so all
 * four are valid and `Address` picks the right variant.
 */
function destinationScVal(to: string): xdr.ScVal {
  return Address.fromString(to.trim()).toScVal();
}

/** Build the unsigned `withdraw` invocation, prepared against the network. */
export async function buildWithdraw(params: {
  vaultContract: string;
  token: string;
  to: string;
  amount: string;
  source: string;
}) {
  const server = new rpc.Server(RPC_URL);
  const account = await server.getAccount(params.source);
  const contract = new Contract(params.vaultContract);

  const operation = contract.call(
    "withdraw",
    Address.fromString(params.token).toScVal(),
    destinationScVal(params.to),
    nativeToScVal(toStroops(params.amount), { type: "i128" }),
  );

  const built = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(operation)
    .setTimeout(60)
    .build();

  // Simulation computes the footprint and resource fee, and is also where a
  // bad amount or an unauthorised caller surfaces — before anything is signed.
  return server.prepareTransaction(built);
}

export interface WithdrawResult {
  hash: string;
  ledger?: number;
}

/** Build, sign with the merchant's wallet, submit, and wait for the result. */
export async function withdraw(params: {
  vaultContract: string;
  token: string;
  to: string;
  amount: string;
  source: string;
}): Promise<WithdrawResult> {
  const prepared = await buildWithdraw(params);

  const signed = await signTransaction(prepared.toXDR(), {
    networkPassphrase: NETWORK_PASSPHRASE,
    address: params.source,
  });

  if (signed.error) {
    throw new Error(String(signed.error));
  }

  const server = new rpc.Server(RPC_URL);
  const envelope = TransactionBuilder.fromXDR(
    signed.signedTxXdr,
    NETWORK_PASSPHRASE,
  );

  const sent = await server.sendTransaction(envelope);
  if (sent.status === "ERROR") {
    throw new Error(`Network rejected the transaction: ${sent.hash}`);
  }

  // Poll rather than trusting the submission ack: a transaction can be
  // accepted into the queue and still fail when it is applied.
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    const result = await server.getTransaction(sent.hash);

    if (result.status === "SUCCESS") {
      return { hash: sent.hash, ledger: result.ledger };
    }
    if (result.status === "FAILED") {
      throw new Error(`Withdrawal failed on-chain (${sent.hash})`);
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  throw new Error(
    `Withdrawal submitted but not confirmed within 45s (${sent.hash})`,
  );
}
