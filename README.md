# Root — dashboard

The merchant console for [Root](https://github.com/Root-Orgs/Root-backend),
Stellar deposit infrastructure built on CAP-84 muxed contract addresses.

Next.js 16, React 19, Tailwind 4.

## Running it

```bash
pnpm install
cp .env.example .env.local      # point at your Root API
pnpm dev                        # http://localhost:3000
```

The backend must be running — see the
[server quickstart](https://github.com/Root-Orgs/Root-backend#quickstart).

| Variable | Default |
|---|---|
| `NEXT_PUBLIC_API_BASE` | `http://localhost:8080` |

## What it does

**Create a vault.** Connect Freighter and Root deploys the contract for you,
paying the fee, with your address as its admin. Freighter is used only to
*read* your address — nothing is signed in the browser — so every path falls
back to pasting an address manually if the extension is missing.

**Issue deposit addresses.** One per customer, with a QR code. Addresses are
derived locally: issuing one costs no transaction.

**Watch deposits land.** Balances and the deposit feed poll every five
seconds, each row linking to the transaction on stellar.expert.

**Manage API keys.** Scoped `read` or `write`, optionally pinned to one vault,
with `last_used_at` so a forgotten key is visible. Secrets are shown once.

## Two details worth knowing

**The address list shows its own structure.** Every deposit address derived
from one vault shares the contract-id prefix and differs only in the mux-id
tail, so the shared part is dimmed and the customer's id highlighted:

```
WD2CREE4YBQVTJLTCJTTF6NNRPC4YZQQJBXCF5KU3XPEC2EECFXO4AAAAAAAAAAAAHDPQ
└──────────────── same contract ─────────────────┘└─── alice ───┘
```

That is the entire premise of the product, and it is otherwise invisible in a
wall of base32.

**Amounts never become JavaScript numbers.** Stellar amounts are `i128` with
7 decimal places; `JSON.parse` silently rounds past 2⁵³, which starts
corrupting balances around 900 million units. The API returns them as strings
and `formatAmount` does string arithmetic — tested at `i128::MAX`.

## Development

```bash
pnpm test     # vitest
pnpm lint
pnpm build
```

## License

MIT
