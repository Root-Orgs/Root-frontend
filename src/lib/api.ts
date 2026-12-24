/**
 * Client for the Root API.
 *
 * Amounts arrive as decimal strings, not numbers: Stellar amounts are i128
 * with 7 decimal places, and `JSON.parse` would silently round anything past
 * 2^53. Nothing in this file converts a balance to a `number`.
 */

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8080";

export interface Session {
  token: string;
  merchant_id: string;
  email: string;
}

export interface Vault {
  id: string;
  merchant_id: string;
  contract_address: string;
  network: string;
  label: string | null;
  start_ledger: number;
  created_at: string;
}

export interface Customer {
  id: string;
  vault_id: string;
  mux_id: number;
  reference: string | null;
  deposit_address: string;
  created_at: string;
}

export interface Deposit {
  id: string;
  vault_id: string;
  customer_id: string | null;
  mux_id: number | null;
  event_cursor: string;
  tx_hash: string;
  ledger: number;
  closed_at: string;
  token: string;
  asset: string;
  amount: string;
  from_address: string;
}

export interface BalanceRow {
  customer_id: string;
  mux_id: number;
  balance: string;
}

export interface Balances {
  asset: string;
  vault_total: string;
  withdrawn: string;
  vault_balance: string;
  customers: BalanceRow[];
}

export interface WithdrawalRow {
  id: string;
  vault_id: string;
  event_cursor: string;
  tx_hash: string;
  ledger: number;
  closed_at: string;
  token: string;
  asset: string;
  amount: string;
  to_address: string;
}

export interface Reconciliation {
  asset: string;
  token: string;
  contract_address: string;
  credited: string;
  withdrawn: string;
  expected: string;
  on_chain: string;
  drift: string;
  in_sync: boolean;
  explanation: string;
}

export interface ApiKey {
  id: string;
  merchant_id: string;
  key_prefix: string;
  name: string | null;
  vault_id: string | null;
  scope: "read" | "write";
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface Webhook {
  id: string;
  vault_id: string;
  url: string;
  active: boolean;
  created_at: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  { token, ...init }: RequestInit & { token?: string } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    // A network-level failure has no status; say so plainly rather than
    // rendering "undefined" at the user.
    throw new ApiError(`Cannot reach the API at ${API_BASE}`, 0);
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch {
      /* non-JSON error body; keep the generic message */
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  signup: (email: string, password: string) =>
    request<Session>("/v1/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<Session>("/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  vaults: (token: string) => request<Vault[]>("/v1/vaults", { token }),

  createVault: (
    token: string,
    body: { contract_address: string; label?: string; start_ledger: number },
  ) =>
    request<Vault>("/v1/vaults", {
      method: "POST",
      token,
      body: JSON.stringify(body),
    }),

  deployVault: (
    token: string,
    body: { admin_address: string; label?: string },
  ) =>
    request<Vault & { tx_hash: string; admin_address: string }>(
      "/v1/vaults/deploy",
      { method: "POST", token, body: JSON.stringify(body) },
    ),

  vault: (token: string, id: string) =>
    request<Vault>(`/v1/vaults/${id}`, { token }),

  customers: (token: string, vaultId: string) =>
    request<Customer[]>(`/v1/vaults/${vaultId}/customers`, { token }),

  createCustomer: (token: string, vaultId: string, reference?: string) =>
    request<Customer>(`/v1/vaults/${vaultId}/customers`, {
      method: "POST",
      token,
      body: JSON.stringify({ reference: reference || null }),
    }),

  balances: (token: string, vaultId: string, asset = "native") =>
    request<Balances>(`/v1/vaults/${vaultId}/balances?asset=${asset}`, {
      token,
    }),

  deposits: (token: string, vaultId: string, limit = 50) =>
    request<Deposit[]>(`/v1/vaults/${vaultId}/deposits?limit=${limit}`, {
      token,
    }),

  withdrawals: (token: string, vaultId: string, limit = 50) =>
    request<WithdrawalRow[]>(
      `/v1/vaults/${vaultId}/withdrawals?limit=${limit}`,
      { token },
    ),

  reconciliation: (token: string, vaultId: string, asset = "native") =>
    request<Reconciliation>(
      `/v1/vaults/${vaultId}/reconciliation?asset=${asset}`,
      { token },
    ),

  webhooks: (token: string, vaultId: string) =>
    request<{ webhooks: Webhook[]; deliveries: Record<string, number> }>(
      `/v1/vaults/${vaultId}/webhooks`,
      { token },
    ),

  apiKeys: (token: string) => request<ApiKey[]>("/v1/api-keys", { token }),

  createApiKey: (
    token: string,
    body: { name?: string; vault_id?: string; scope?: "read" | "write" },
  ) =>
    request<ApiKey & { secret: string }>("/v1/api-keys", {
      method: "POST",
      token,
      body: JSON.stringify(body),
    }),

  revokeApiKey: (token: string, keyId: string) =>
    request<void>(`/v1/api-keys/${keyId}`, { method: "DELETE", token }),

  createWebhook: (token: string, vaultId: string, url: string) =>
    request<Webhook & { secret: string }>(`/v1/vaults/${vaultId}/webhooks`, {
      method: "POST",
      token,
      body: JSON.stringify({ url }),
    }),
};

/**
 * Format a stroop amount for display without ever going through `number`.
 *
 * Stellar amounts carry 7 decimal places. Dividing by 1e7 in JS loses
 * precision on large balances, so this is done as string surgery.
 */
export function formatAmount(stroops: string, decimals = 7): string {
  const negative = stroops.startsWith("-");
  const digits = (negative ? stroops.slice(1) : stroops).padStart(
    decimals + 1,
    "0",
  );

  const whole = digits.slice(0, digits.length - decimals);
  const fraction = digits.slice(digits.length - decimals).replace(/0+$/, "");

  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${grouped}${fraction ? `.${fraction}` : ""}`;
}

/** Length of the shared prefix across a set of strings. */
export function commonPrefixLength(values: string[]): number {
  if (values.length < 2) return 0;

  let length = 0;
  const first = values[0];
  outer: for (; length < first.length; length++) {
    for (const value of values) {
      if (value[length] !== first[length]) break outer;
    }
  }
  return length;
}
