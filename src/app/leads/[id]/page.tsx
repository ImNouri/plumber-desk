"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Button, Card, Input, money } from "@/components/ui";

type Lead = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  description: string | null;
};

type Quote = {
  id: string;
  status: "draft" | "sent" | "accepted";
  vat_rate: number;
};

type Item = {
  id: string;
  description: string;
  qty: number;
  unit_price_cents: number;
};

export default function LeadPage() {
  const params = useParams<{ id: string }>();
  const leadId = params.id;

  const [lead, setLead] = useState<Lead | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  const [desc, setDesc] = useState("");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");

  async function load() {
    const { data: leadData } = await supabase
      .from("leads")
      .select("*")
      .eq("id", leadId)
      .single();
    setLead(leadData);

    const { data: quoteData } = await supabase
      .from("quotes")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setQuote(quoteData);

    if (quoteData) {
      const { data: itemData } = await supabase
        .from("quote_items")
        .select("*")
        .eq("quote_id", quoteData.id)
        .order("created_at");
      setItems(itemData ?? []);
    } else {
      setItems([]);
    }

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [leadId]);

  async function ensureQuote() {
    if (quote) return quote;
    const { data } = await supabase
      .from("quotes")
      .insert({ lead_id: leadId, vat_rate: 21 })
      .select()
      .single();
    setQuote(data);
    return data as Quote;
  }

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!desc.trim()) return;
    const q = await ensureQuote();
    const cents = Math.round(parseFloat(price || "0") * 100) || 0;
    await supabase.from("quote_items").insert({
      quote_id: q.id,
      description: desc.trim(),
      qty: Math.max(1, parseInt(qty || "1", 10)),
      unit_price_cents: cents,
    });
    setDesc("");
    setQty("1");
    setPrice("");
    load();
  }

  async function updateQty(item: Item, next: number) {
    const q = Math.max(1, next);
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, qty: q } : i))
    );
    await supabase.from("quote_items").update({ qty: q }).eq("id", item.id);
  }

  async function updatePrice(item: Item, nextCents: number) {
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id ? { ...i, unit_price_cents: nextCents } : i
      )
    );
    await supabase
      .from("quote_items")
      .update({ unit_price_cents: nextCents })
      .eq("id", item.id);
  }

  async function removeItem(item: Item) {
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    await supabase.from("quote_items").delete().eq("id", item.id);
  }

  async function setStatus(status: Quote["status"]) {
    if (!quote) return;
    await supabase.from("quotes").update({ status }).eq("id", quote.id);
    if (status === "accepted") {
      await supabase
        .from("quotes")
        .update({ accepted_at: new Date().toISOString() })
        .eq("id", quote.id);
    }
    load();
  }

  const subtotal = items.reduce((s, i) => s + i.qty * i.unit_price_cents, 0);
  const vat = Math.round(subtotal * ((quote?.vat_rate ?? 21) / 100));
  const total = subtotal + vat;

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-6 text-muted">Loading…</main>
    );
  }

  if (!lead) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-6">
        <p className="text-muted">Lead not found.</p>
        <Link href="/" className="text-sm text-accent underline">
          Back to leads
        </Link>
      </main>
    );
  }

  const statusStyle: Record<Quote["status"], string> = {
    draft: "bg-slate-100 text-slate-600",
    sent: "bg-amber-100 text-amber-800",
    accepted: "bg-teal-100 text-teal-800",
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <Link href="/" className="text-sm text-muted hover:text-ink">
        ← Leads
      </Link>

      <div className="mt-3 mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {lead.name}
        </h1>
        {lead.address && <p className="text-sm text-muted">{lead.address}</p>}
        {lead.phone && (
          <a
            href={`tel:${lead.phone}`}
            className="text-sm font-medium text-accent hover:underline"
          >
            {lead.phone}
          </a>
        )}
        {lead.description && (
          <p className="mt-2 text-sm text-slate-600">{lead.description}</p>
        )}
      </div>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">Quote</h2>
        {quote && (
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${statusStyle[quote.status]}`}
          >
            {quote.status}
          </span>
        )}
      </div>

      {items.length > 0 && (
        <Card className="mb-4 divide-y divide-line">
          {items.map((item) => (
            <div key={item.id} className="p-3">
              <div className="text-sm font-medium text-ink">
                {item.description}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1 text-xs text-muted">
                  Qty
                  <input
                    type="number"
                    min={1}
                    value={item.qty}
                    onChange={(e) =>
                      updateQty(item, parseInt(e.target.value || "1", 10))
                    }
                    className="num w-16 rounded-md border border-line px-2 py-1 text-base text-ink focus:border-accent focus:outline-none"
                  />
                </label>
                <label className="flex items-center gap-1 text-xs text-muted">
                  Unit
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={(item.unit_price_cents / 100).toString()}
                    onChange={(e) =>
                      updatePrice(
                        item,
                        Math.round(parseFloat(e.target.value || "0") * 100)
                      )
                    }
                    className="num w-24 rounded-md border border-line px-2 py-1 text-base text-ink focus:border-accent focus:outline-none"
                  />
                </label>
                <span className="num ml-auto text-sm font-semibold text-ink">
                  {money(item.qty * item.unit_price_cents)}
                </span>
                <Button
                  variant="danger"
                  onClick={() => removeItem(item)}
                  className="px-2.5 py-1 text-xs"
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}

      <Card className="p-4">
        <form onSubmit={addItem} className="grid gap-2">
          <Input
            placeholder="Line item — e.g. Replace radiator valve"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
          <div className="grid grid-cols-3 gap-2">
            <Input
              type="number"
              min={1}
              placeholder="Qty"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
            <Input
              className="col-span-2"
              type="number"
              min={0}
              step="0.01"
              placeholder="Unit price (EUR)"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <Button type="submit">Add line</Button>
        </form>
      </Card>

      {items.length > 0 && (
        <Card className="mt-4 p-4">
          <div className="flex justify-between text-sm text-muted">
            <span>Subtotal</span>
            <span className="num">{money(subtotal)}</span>
          </div>
          <div className="mt-1 flex justify-between text-sm text-muted">
            <span>VAT {quote?.vat_rate ?? 21}%</span>
            <span className="num">{money(vat)}</span>
          </div>
          <div className="mt-3 flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
            <span>Total</span>
            <span className="num">{money(total)}</span>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {(["draft", "sent", "accepted"] as const).map((s) => (
              <Button
                key={s}
                variant={quote?.status === s ? "primary" : "secondary"}
                onClick={() => setStatus(s)}
                className="capitalize"
              >
                {s}
              </Button>
            ))}
          </div>

          <Link
            href={`/leads/${leadId}/invoice`}
            className="mt-3 flex w-full items-center justify-center rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50"
          >
            Invoice →
          </Link>
        </Card>
      )}
    </main>
  );
}
