"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, type Vault } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Button, Card, Copyable } from "@/components/ui";
import { PageHeading } from "@/components/PageHeading";

export default function ProfilePage() {
  const { session, signOut } = useSession();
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
      <PageHeading title="Profile" lead="Your Root account." />

      <div className="space-y-6">
        <Card title="Account">
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs text-muted">Email</dt>
              <dd className="mt-0.5">{session.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Merchant ID</dt>
              <dd className="mt-0.5">
                <Copyable value={session.merchant_id}>
                  <span className="font-mono text-xs">{session.merchant_id}</span>
                </Copyable>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Vaults</dt>
              <dd className="mt-0.5 font-mono">{vaults.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Network</dt>
              <dd className="mt-0.5">Stellar testnet · Protocol 30</dd>
            </div>
          </dl>
        </Card>

        <Card
          title="Session"
          subtitle="Dashboard sessions last 12 hours. Your backend should use an API key instead."
        >
          <Button variant="ghost" onClick={signOut}>
            Sign out
          </Button>
        </Card>
      </div>
    </>
  );
}
