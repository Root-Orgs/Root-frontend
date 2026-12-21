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
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "bg-accent text-[#06120a] hover:brightness-110"
      : "border border-line text-ink hover:bg-surface-2";

  // `className` is merged, not spread through. Spreading it with the rest of
  // the props let a caller's className replace every style this component
  // sets — which silently rendered an unstyled button.
  return (
    <button className={`${base} ${styles} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  icon,
  trailing,
  action,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  icon?: React.ReactNode;
  trailing?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted">{label}</span>
        {action}
      </span>

      <span className="flex items-stretch overflow-hidden rounded-lg border border-line bg-surface-2 transition focus-within:border-accent">
        {icon && (
          <span className="flex w-10 shrink-0 items-center justify-center border-r border-line text-faint">
            {icon}
          </span>
        )}
        <input
          className="w-full bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-faint"
          {...props}
        />
        {trailing && (
          <span className="flex shrink-0 items-center pr-2">{trailing}</span>
        )}
      </span>

      {hint && <span className="mt-1 block text-xs text-faint">{hint}</span>}
    </label>
  );
}

/** Horizontal rule with a word in the middle. */
export function Divider({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-line" />
      <span className="text-[10px] font-semibold tracking-widest text-faint">
        {children}
      </span>
      <span className="h-px flex-1 bg-line" />
    </div>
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
