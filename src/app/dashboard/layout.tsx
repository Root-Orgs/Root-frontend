"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/lib/session";
import { Button } from "@/components/ui";
import { RootMark } from "@/components/RootLogo";

/**
 * Shell for every dashboard page.
 *
 * The auth guard lives here rather than in each page, so a new page cannot
 * ship unprotected by forgetting to call `useSession`.
 */

const NAV = [
  { href: "/dashboard", label: "Vaults", icon: VaultIcon, exact: true },
  { href: "/dashboard/api-keys", label: "API keys", icon: KeyIcon },
  { href: "/dashboard/profile", label: "Profile", icon: UserIcon },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session, loading, signOut } = useSession();
  const pathname = usePathname();

  if (loading || !session) {
    return (
      <main className="grid min-h-screen place-items-center">
        <p className="text-sm text-muted">Loading…</p>
      </main>
    );
  }

  const isActive = (item: (typeof NAV)[number]) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <RootMark className="text-accent" />
            <span className="text-base font-semibold tracking-tight">Root</span>
            <span className="ml-1 rounded-full border border-line px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted">
              testnet
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted sm:block">
              {session.email}
            </span>
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-8 px-6 py-8">
        <nav className="hidden w-48 shrink-0 md:block">
          <ul className="sticky top-24 space-y-1">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                      active
                        ? "bg-surface-2 font-medium text-ink"
                        : "text-muted hover:bg-surface hover:text-ink"
                    }`}
                  >
                    <Icon />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Horizontal nav on narrow screens, where a sidebar costs more width
            than the content can spare. */}
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 backdrop-blur md:hidden">
          <ul className="flex">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href} className="flex-1">
                  <Link
                    href={item.href}
                    className={`flex flex-col items-center gap-1 py-2.5 text-[11px] ${
                      isActive(item) ? "text-accent" : "text-muted"
                    }`}
                  >
                    <Icon />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <main className="min-w-0 flex-1 pb-20 md:pb-0">{children}</main>
      </div>
    </div>
  );
}

function VaultIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="12" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="10.5" cy="8" r="1.8" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="5.5" cy="5.5" r="3" stroke="currentColor" strokeWidth="1.3" />
      <path d="M7.7 7.7 13 13M11 11l1.4-1.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="5.5" r="2.75" stroke="currentColor" strokeWidth="1.3" />
      <path d="M2.75 13.5a5.25 5.25 0 0 1 10.5 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
