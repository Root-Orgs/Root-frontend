"use client";

import { useState } from "react";

export function Card({
  title,
  subtitle,
  action,
  children,
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-surface">
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="text-sm font-semibold">{title}</h2>}
            {subtitle && (
              <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
            )}
          </div>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Button({
  children,
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "bg-accent text-[#06120a] hover:brightness-110"
      : "border border-line text-ink hover:bg-surface-2";

  return (
    <button className={`${base} ${styles}`} {...props}>
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">
        {label}
      </span>
      <input
        className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm outline-none placeholder:text-faint focus:border-accent"
        {...props}
      />
      {hint && <span className="mt-1 block text-xs text-faint">{hint}</span>}
    </label>
  );
}

export function Notice({
  kind = "error",
  children,
}: {
  kind?: "error" | "info";
  children: React.ReactNode;
}) {
  const styles =
    kind === "error"
      ? "border-red-900/60 bg-red-950/40 text-red-200"
      : "border-line bg-surface-2 text-muted";

  return (
    <p className={`rounded-lg border px-3 py-2 text-xs ${styles}`}>
      {children}
    </p>
  );
}

export function Copyable({
  value,
  children,
  className = "",
}: {
  value: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard is unavailable over plain http on some browsers. Say so
      // instead of looking like the click did nothing.
      window.prompt("Copy this address:", value);
    }
  }

  return (
    <button
      onClick={copy}
      title="Copy"
      className={`group text-left transition hover:opacity-80 ${className}`}
    >
      {children ?? <span className="font-mono text-xs">{value}</span>}
      <span className="ml-2 text-[10px] uppercase tracking-wide text-faint group-hover:text-accent">
        {copied ? "copied" : "copy"}
      </span>
    </button>
  );
}

/**
 * Render a `W...` deposit address so its structure is legible.
 *
 * Every address derived from one vault shares the same 32-byte contract id
 * and differs only in the trailing mux id. Dimming the shared part and
 * highlighting the tail shows at a glance that these are all the *same*
 * contract — which is the entire premise of the product, and is otherwise
 * invisible in a wall of base32.
 */
export function MuxedAddress({
  address,
  sharedPrefix,
}: {
  address: string;
  sharedPrefix: number;
}) {
  if (sharedPrefix <= 0 || sharedPrefix >= address.length) {
    return <span className="font-mono text-xs break-all">{address}</span>;
  }

  return (
    <span className="font-mono text-xs break-all">
      <span className="text-faint">{address.slice(0, sharedPrefix)}</span>
      <span className="font-semibold text-accent">
        {address.slice(sharedPrefix)}
      </span>
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="py-8 text-center text-sm text-muted">{children}</p>
  );
}
