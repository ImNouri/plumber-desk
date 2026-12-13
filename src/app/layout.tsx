import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { AuthGate } from "@/components/auth-gate";
import { SignOutButton } from "@/components/sign-out-button";
import "./globals.css";

export const instant = false;

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Plumber Desk",
  description: "Quotes and invoices for small plumbing businesses.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur">
          <div className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-sm font-bold text-accent-ink">
                P
              </span>
              <span className="text-base font-semibold tracking-tight text-ink">
                Plumber Desk
              </span>
            </Link>
            <div className="flex items-center gap-1">
              <nav className="flex items-center gap-1">
                <Link
                  href="/"
                  className="rounded-md px-3 py-2 text-sm font-medium text-muted hover:bg-black/5 hover:text-ink"
                >
                  Leads
                </Link>
                <Link
                  href="/export"
                  className="rounded-md px-3 py-2 text-sm font-medium text-muted hover:bg-black/5 hover:text-ink"
                >
                  Export
                </Link>
              </nav>
              <SignOutButton />
            </div>
          </div>
        </header>
        <Suspense fallback={null}>
          <AuthGate>{children}</AuthGate>
        </Suspense>
      </body>
    </html>
  );
}
