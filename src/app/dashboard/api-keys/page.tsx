"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, type Vault } from "@/lib/api";
import { useSession } from "@/lib/session";
import { ApiKeys } from "@/components/ApiKeys";
import { Card } from "@/components/ui";
import { PageHeading } from "@/components/PageHeading";

export default function ApiKeysPage() {
  const { session } = useSession();
  const [vaults, setVaults] = useState<Vault[]>([]);

  const load = useCallback(async () => {
    if (!session) return;
    try {
      setVaults(await api.vaults(session.token));
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
    }
  }, [session]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      await load();
      if (cancelled) return;
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [load]);

  if (!session) return null;

  return (
    <>
      <PageHeading
        title="API keys"
        lead="Credentials for your backend. These do not expire — rotate and revoke them here."
      />

      <div className="space-y-6">
        <ApiKeys token={session.token} vaults={vaults} />

        <Card title="Using a key">
          <pre className="overflow-x-auto rounded-lg border border-line bg-surface-2 p-4 text-[11px] leading-relaxed sm:text-xs">
            <code className="font-mono text-ink">{`curl -X POST $ROOT/v1/vaults/$VAULT_ID/customers \\
  -H "authorization: Bearer rk_test_…" \\
  -H "content-type: application/json" \\
  -d '{"reference":"alice"}'`}</code>
          </pre>
          <p className="mt-3 text-xs text-muted">
            A <strong className="text-ink">read</strong> key is refused on every
            route that changes something. A key scoped to one vault cannot reach
            another, and no key can create or revoke keys — that stays here, so
            a leaked credential cannot renew itself or lock you out.
          </p>
        </Card>
      </div>
    </>
  );
}
