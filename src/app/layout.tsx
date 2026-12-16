import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Root — one contract, a million deposit addresses",
  description:
    "Stellar deposit infrastructure built on CAP-84 muxed contract addresses.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
