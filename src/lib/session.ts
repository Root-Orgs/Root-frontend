"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "./api";

const KEY = "root.session";

export function saveSession(session: Session) {
  window.localStorage.setItem(KEY, JSON.stringify(session));
}

export function clearSession() {
  window.localStorage.removeItem(KEY);
}

export function readSession(): Session | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    return parsed?.token ? (parsed as Session) : null;
  } catch {
    // Corrupt entry: drop it rather than crashing every render.
    window.localStorage.removeItem(KEY);
    return null;
  }
}

/**
 * Session for a protected page.
 *
 * `loading` exists so a page never flashes its signed-out state before
 * localStorage has been read — on the server `readSession` returns null, and
 * rendering that as "logged out" would redirect a signed-in user away.
 */
export function useSession() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const found = readSession();
    setSession(found);
    setLoading(false);
    if (!found) router.replace("/login");
  }, [router]);

  const signOut = useCallback(() => {
    clearSession();
    setSession(null);
    router.replace("/login");
  }, [router]);

  return { session, loading, signOut };
}
