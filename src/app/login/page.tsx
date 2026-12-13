"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button, Card, Input } from "@/components/ui";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError(null);

    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/`
            : undefined,
      },
    });

    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    setSent(true);
  }

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-4 py-10">
      <h1 className="text-2xl font-bold tracking-tight text-ink">
        Sign in
      </h1>
      <p className="mt-1 mb-6 text-sm text-muted">
        We email you a link. No password to forget.
      </p>

      {sent ? (
        <Card className="p-5">
          <p className="text-base font-medium text-ink">Check your inbox</p>
          <p className="mt-1 text-sm text-muted">
            We sent a sign-in link to <strong>{email}</strong>. Open it on this
            device.
          </p>
          <Button
            variant="ghost"
            className="mt-3 px-0"
            onClick={() => setSent(false)}
          >
            Use a different email
          </Button>
        </Card>
      ) : (
        <Card className="p-5">
          <form onSubmit={sendLink} className="grid gap-3">
            <Input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={loading}>
              {loading ? "Sending…" : "Send sign-in link"}
            </Button>
          </form>
        </Card>
      )}
    </main>
  );
}
