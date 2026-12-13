"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Button, Card, Input } from "@/components/ui";

type Lead = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  description: string | null;
};

export default function Home() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  async function load() {
    const { data } = await supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false });
    setLeads(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function addLead(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await supabase.from("leads").insert({
      name: name.trim(),
      phone: phone.trim() || null,
      address: address.trim() || null,
      description: description.trim() || null,
    });
    setName("");
    setPhone("");
    setAddress("");
    setDescription("");
    setOpen(false);
    load();
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Leads
          </h1>
          <p className="mt-1 text-sm text-muted">
            {loading ? "Loading…" : `${leads.length} total`}
          </p>
        </div>
        <Button onClick={() => setOpen((v) => !v)}>
          {open ? "Close" : "+ New lead"}
        </Button>
      </div>

      {open && (
        <Card className="mb-6 p-4">
          <form onSubmit={addLead} className="grid gap-3">
            <Input
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              type="tel"
              placeholder="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              placeholder="Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <textarea
              placeholder="What's the job?"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-slate-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
            <div className="flex gap-2">
              <Button type="submit" className="flex-1">
                Save lead
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? null : leads.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-base font-medium text-ink">No leads yet</p>
          <p className="mt-1 text-sm text-muted">
            Add your first customer to start a quote.
          </p>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {leads.map((lead) => (
            <li key={lead.id}>
              <Card className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-ink">
                      {lead.name}
                    </p>
                    {lead.address && (
                      <p className="truncate text-sm text-muted">
                        {lead.address}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Link
                      href={`/leads/${lead.id}/edit`}
                      className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted hover:bg-slate-50 hover:text-ink"
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/leads/${lead.id}`}
                      className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-ink hover:bg-teal-800"
                    >
                      Quote
                    </Link>
                  </div>
                </div>

                {lead.description && (
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                    {lead.description}
                  </p>
                )}

                {lead.phone && (
                  <div className="mt-3 border-t border-line pt-2">
                    <a
                      href={`tel:${lead.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-sm font-medium text-accent hover:underline"
                    >
                      {lead.phone}
                    </a>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
