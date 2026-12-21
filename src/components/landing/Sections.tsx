import Link from "next/link";
import { VaultMark } from "./Navbar";

function Heading({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-medium uppercase tracking-widest text-accent">
        {eyebrow}
      </p>
      <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
        {title}
      </h2>
      {lead && (
        <p className="mt-4 text-pretty leading-relaxed text-muted">{lead}</p>
      )}
    </div>
  );
}

export function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Deploy a vault",
      body: "Connect your wallet and Root deploys one Soroban contract, paying the fee. Your address is its admin — Root can never move the funds.",
    },
    {
      n: "02",
      title: "Issue addresses",
      body: "One API call per customer returns a W… address derived from that contract. It is local arithmetic: no transaction, no reserve, no cost.",
    },
    {
      n: "03",
      title: "Customers pay",
      body: "From any wallet, with no memo to remember. Funds land in the vault already consolidated, and the ledger records which customer paid.",
    },
    {
      n: "04",
      title: "You get told",
      body: "Root reads the attribution off-chain and fires a signed webhook in about ten seconds. Credit your own ledger and move on.",
    },
  ];

  return (
    <section id="how" className="border-t border-line bg-bg/80 py-24 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-6">
        <Heading
          eyebrow="How it works"
          title="Deposits that attribute themselves"
          lead="The old way is one account per customer — a reserve each, a creation transaction each, and a sweep to collect it all. The other old way is a shared address plus a memo, which breaks the moment a sender forgets it."
        />

        <ol className="mt-14 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <li key={step.n} className="bg-surface p-6">
              <span className="font-mono text-xs text-accent">{step.n}</span>
              <h3 className="mt-3 text-sm font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {step.body}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-10 overflow-x-auto rounded-xl border border-line bg-surface p-6">
          <p className="mb-4 text-xs text-muted">
            Every address below belongs to the same contract. Dimmed is the
            shared contract id; highlighted is the customer.
          </p>
          <div className="space-y-1.5 font-mono text-[11px] sm:text-xs">
            {[
              ["alice", "AAAAAAAAAAAAHDPQ"],
              ["bob", "AAAAAAAAAAAAKS4Q"],
              ["carol", "AAAAAAAAAAAAH43K"],
            ].map(([who, tail]) => (
              <div key={who} className="flex items-baseline gap-3 whitespace-nowrap">
                <span className="w-12 shrink-0 text-muted">{who}</span>
                <span className="text-faint">
                  WD2CREE4YBQVTJLTCJTTF6NNRPC4YZQQJBXCF5KU3XPEC2EECFXO4
                </span>
                <span className="font-semibold text-accent">{tail}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Features() {
  const features = [
    {
      title: "No reserve, no sweep",
      body: "One on-chain account regardless of customer count. Nothing to fund per user, nothing to consolidate afterwards.",
    },
    {
      title: "Memo-free",
      body: "Attribution rides in the address itself. Senders cannot forget it, so you stop losing deposits to support tickets.",
    },
    {
      title: "Deposits cannot double-credit",
      body: "Every deposit is keyed by its ledger event id with a unique constraint, so a worker replaying after a crash credits nothing twice.",
    },
    {
      title: "Signed webhooks",
      body: "HMAC-SHA256 over the timestamp and body, so a captured delivery cannot be replayed. Retries back off; duplicates never fire.",
    },
    {
      title: "Scoped API keys",
      body: "Read or write, optionally pinned to a single vault, revocable instantly, with last-used timestamps so forgotten keys are visible.",
    },
    {
      title: "You hold the keys",
      body: "The vault's admin is your address. Root signs the deployment and pays the fee, and still cannot move one stroop.",
    },
  ];

  return (
    <section id="features" className="border-t border-line bg-bg/80 py-24 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-6">
        <Heading
          eyebrow="Features"
          title="Built like it handles real money"
        />

        <div className="mt-14 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="bg-surface p-6">
              <h3 className="text-sm font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {feature.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Developers() {
  return (
    <section id="developers" className="border-t border-line bg-bg/80 py-24 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-6">
        <Heading
          eyebrow="Developers"
          title="Two calls to take a deposit"
          lead="A REST API with API keys that do not expire. No SDK required."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <CodeBlock
            label="Issue a deposit address"
            code={`curl -X POST $ROOT/v1/vaults/$VAULT/customers \\
  -H "authorization: Bearer rk_test_…" \\
  -H "content-type: application/json" \\
  -d '{"reference":"alice"}'

{
  "mux_id": 1,
  "reference": "alice",
  "deposit_address": "WD2CREE4…AAAAAAAAAAAAHDPQ"
}`}
          />

          <CodeBlock
            label="Receive the deposit"
            code={`POST /your/webhook
Root-Signature: t=1797369868,v1=9f86d081…

{
  "event": "deposit.confirmed",
  "mux_id": 1,
  "amount": "42000000",
  "asset": "native",
  "tx_hash": "ce056c96afd6aa57…",
  "ledger": 6367737
}`}
          />
        </div>

        <p className="mt-8 text-center text-sm text-muted">
          Full reference in the{" "}
          <a
            href="https://github.com/Root-Orgs/Root-backend#api"
            target="_blank"
            rel="noreferrer"
            className="text-accent underline underline-offset-4 hover:brightness-110"
          >
            README
          </a>
          , including a copy-pasteable webhook verifier.
        </p>
      </div>
    </section>
  );
}

function CodeBlock({ label, code }: { label: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="border-b border-line px-4 py-2.5">
        <span className="text-xs font-medium text-muted">{label}</span>
      </div>
      <pre className="overflow-x-auto p-4 text-[11px] leading-relaxed sm:text-xs">
        <code className="font-mono text-ink">{code}</code>
      </pre>
    </div>
  );
}

export function CallToAction() {
  return (
    <section className="border-t border-line bg-bg/80 py-24 backdrop-blur-xl">
      <div className="mx-auto max-w-3xl px-6 text-center">
        <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          Deploy a vault in under a minute
        </h2>
        <p className="mt-4 text-muted">
          Running on Stellar testnet. Connect a wallet and Root handles the
          contract.
        </p>
        <Link
          href="/login"
          className="mt-8 inline-block rounded-lg bg-accent px-6 py-3 text-sm font-medium text-[#06120a] transition hover:brightness-110"
        >
          Get started
        </Link>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line bg-bg/80 py-10 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
        <div className="flex items-center gap-2.5">
          <VaultMark />
          <span className="text-sm font-semibold">Root</span>
          <span className="text-xs text-faint">
            Stellar deposit infrastructure
          </span>
        </div>

        <div className="flex items-center gap-6 text-xs text-muted">
          <a
            href="https://github.com/Root-Orgs/Root-backend"
            target="_blank"
            rel="noreferrer"
            className="hover:text-ink"
          >
            Backend
          </a>
          <a
            href="https://github.com/Root-Orgs/Root-frontend"
            target="_blank"
            rel="noreferrer"
            className="hover:text-ink"
          >
            Dashboard
          </a>
          <a
            href="https://github.com/stellar/stellar-protocol/pull/2020"
            target="_blank"
            rel="noreferrer"
            className="hover:text-ink"
          >
            CAP-84
          </a>
        </div>
      </div>
    </footer>
  );
}
