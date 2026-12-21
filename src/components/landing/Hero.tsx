"use client";

import Link from "next/link";
import { InflowBackground } from "./InflowBackground";

/**
 * The vault sits at the animation's convergence point, so the streams
 * visibly terminate in it rather than near it.
 */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <InflowBackground />

      {/* Fades the fan into the page at the very bottom only — a full-height
          scrim would erase the streams exactly where they are widest. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-bg" />

      <div className="relative mx-auto max-w-6xl px-6 pt-44 pb-28 sm:pt-52">
        <div className="flex justify-center">
          <VaultCard />
        </div>

        <div className="relative mx-auto mt-16 max-w-2xl text-center">
          {/* A local scrim keeps the headline legible without hiding the
              animation around it. */}
          <div className="pointer-events-none absolute -inset-x-16 -inset-y-10 -z-10 bg-bg/75 blur-2xl" />
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 text-xs text-muted backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Built on CAP-84 · Stellar Protocol 30
          </p>

          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
            One contract.
            <br />
            <span className="text-accent">A million deposit addresses.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-pretty text-base leading-relaxed text-muted">
            Give every customer their own Stellar deposit address. Root tells
            you who paid — with no account per customer, no XLM reserve, no
            sweep transaction, and nothing for the sender to remember.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-[#06120a] transition hover:brightness-110"
            >
              Start accepting deposits
            </Link>
            <a
              href="#developers"
              className="rounded-lg border border-line px-5 py-2.5 text-sm font-medium transition hover:bg-surface"
            >
              Read the API
            </a>
          </div>
        </div>

        <dl className="mx-auto mt-20 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
          {[
            ["1", "on-chain account"],
            ["0", "XLM reserve per customer"],
            ["0", "sweep transactions"],
            ["2⁶⁴", "addresses per contract"],
          ].map(([value, label]) => (
            <div key={label} className="bg-surface px-4 py-5 text-center">
              <dt className="font-mono text-2xl font-semibold text-accent">
                {value}
              </dt>
              <dd className="mt-1 text-[11px] leading-tight text-muted">
                {label}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function VaultCard() {
  return (
    <div className="relative">
      <div className="absolute -inset-10 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative w-72 rounded-2xl border border-accent/30 bg-surface/90 p-5 shadow-2xl backdrop-blur">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium tracking-wide text-muted">
            ROOT VAULT
          </span>
          <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-accent">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
            live
          </span>
        </div>

        <p className="mt-3 break-all font-mono text-[11px] leading-relaxed text-faint">
          CD2CREE4YBQVTJLTCJTTF6NNRPC4YZQQJBXCF5KU3XPEC2EECFXO5DJB
        </p>

        <div className="mt-4 space-y-1.5 border-t border-line pt-3">
          {[
            ["alice", "4.2000000"],
            ["bob", "13.0000000"],
            ["carol", "7.0000000"],
          ].map(([who, amount]) => (
            <div key={who} className="flex justify-between text-xs">
              <span className="text-muted">{who}</span>
              <span className="font-mono text-ink">{amount}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
