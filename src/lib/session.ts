"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "./api";

const KEY = "root.session";

/**
 * localStorage is an external store, so it is read through
 * `useSyncExternalStore` rather than copied into state inside an effect.
 *
 * That avoids the cascading render the effect-plus-setState pattern causes,
 * and gives a correct server snapshot: during SSR there is no session, and
 * React knows to reconcile once the client subscribes instead of hydrating
 * with a value the server could not have seen.
 */

const listeners = new Set<() => void>();
/** Cached parse, so `getSnapshot` returns a stable reference between changes. */
let cached: { raw: string | null; value: Session | null } = {
  raw: null,
  value: null,
};

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab signing in or out should propagate here too.
  window.addEventListener("storage", emit);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", emit);
  };
}

function getSnapshot(): Session | null {
  const raw = window.localStorage.getItem(KEY);
  if (raw === cached.raw) return cached.value;

  let value: Session | null = null;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      value = parsed?.token ? (parsed as Session) : null;
    } catch {
      // Corrupt entry: drop it rather than crashing every render.
      window.localStorage.removeItem(KEY);
    }
  }

  cached = { raw, value };
  return value;
}

/** The server has no localStorage, and must not pretend otherwise. */
function getServerSnapshot(): Session | null {
  return null;
}

export function saveSession(session: Session) {
  window.localStorage.setItem(KEY, JSON.stringify(session));
  emit();
}

export function clearSession() {
  window.localStorage.removeItem(KEY);
  emit();
}

export function readSession(): Session | null {
  if (typeof window === "undefined") return null;
  return getSnapshot();
}

/**
 * Read the session without redirecting.
 *
 * For public pages such as the landing navbar, which only need to know
 * whether to say "Dashboard" or "Get started". Goes through the same external
 * store as `useSession`, so no state is set inside an effect.
 */
export function useSessionValue(): { session: Session | null; hydrated: boolean } {
  const session = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return { session, hydrated };
}

/**
 * Session for a protected page.
 *
 * `loading` stays true until the client has subscribed, so a page never
 * flashes its signed-out state — the server snapshot is always `null`, and
 * rendering that as "logged out" would bounce a signed-in user to /login.
 */
export function useSession() {
  const router = useRouter();
  const session = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (hydrated && !session) router.replace("/login");
  }, [hydrated, session, router]);

  const signOut = useCallback(() => {
    clearSession();
    router.replace("/login");
  }, [router]);

  return { session, loading: !hydrated, signOut };
}
