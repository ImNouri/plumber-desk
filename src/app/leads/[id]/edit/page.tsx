"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Button, Card, Input } from "@/components/ui";

export default function EditLeadPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const leadId = params.id;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("leads")
        .select("*")
        .eq("id", leadId)
        .single();
      if (data) {
        setName(data.name ?? "");
        setPhone(data.phone ?? "");
        setAddress(data.address ?? "");
        setDescription(data.description ?? "");
      }
      setLoading(false);
    }
    load();
  }, [leadId]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    const { error: err } = await supabase
      .from("leads")
      .update({
        name: name.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
        description: description.trim() || null,
      })
      .eq("id", leadId);
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    router.push("/");
  }

  async function remove() {
    if (!confirm("Delete this lead and its quote and invoice?")) return;
    setDeleting(true);
    const { error: err } = await supabase
      .from("leads")
      .delete()
      .eq("id", leadId);
    setDeleting(false);
    if (err) {
      setError(err.message);
      return;
    }
    router.push("/");
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-6 text-muted">Loading…</main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <Link href="/" className="text-sm text-muted hover:text-ink">
        ← Leads
      </Link>

      <h1 className="mt-3 mb-6 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Edit lead
      </h1>

      <Card className="p-4 sm:p-5">
        <form onSubmit={save} className="grid gap-3">
          <label className="grid gap-1">
            <span className="text-xs font-medium text-muted">Name</span>
            <Input
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-medium text-muted">Phone</span>
            <Input
              type="tel"
              placeholder="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-medium text-muted">Address</span>
            <Input
              placeholder="Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-medium text-muted">Job notes</span>
            <textarea
              placeholder="What's the job?"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-slate-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="mt-1 grid gap-2 sm:grid-cols-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50"
            >
              Cancel
            </Link>
          </div>
        </form>
      </Card>

      <Card className="mt-4 border-red-100 p-4">
        <p className="text-sm font-semibold text-ink">Danger zone</p>
        <p className="mt-1 text-sm text-muted">
          Deleting removes the lead, its quote and its invoice. This cannot be
          undone.
        </p>
        <Button
          variant="danger"
          onClick={remove}
          disabled={deleting}
          className="mt-3"
        >
          {deleting ? "Deleting…" : "Delete lead"}
        </Button>
      </Card>
    </main>
  );
}
