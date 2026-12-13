"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Button, Card, money } from "@/components/ui";
import { invoicesToCsv, downloadCsv } from "@/lib/csv";

type Lead = { id: string; name: string; address: string | null };
type Quote = { id: string; status: string; vat_rate: number };
type Item = {
  id: string;
  description: string;
  qty: number;
  unit_price_cents: number;
};
type Invoice = { id: string; number: string; issued_at: string; status: string };

export default function InvoicePage() {
  const params = useParams<{ id: string }>();
  const leadId = params.id;

  const [lead, setLead] = useState<Lead | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

      const { data: invData } = await supabase
        .from("invoices")
        .select("*")
        .eq("quote_id", quoteData.id)
        .maybeSingle();
      setInvoice(invData);
    }

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [leadId]);

  async function createInvoice() {
    if (!quote) return;
    setCreating(true);
    setError(null);

    const { data: num, error: numErr } = await supabase.rpc("next_invoice_number");
    if (numErr) {
      setError(numErr.message);
      setCreating(false);
      return;
    }

    const subtotalCents = items.reduce(
      (s, i) => s + i.qty * i.unit_price_cents,
      0
    );
    const vatRate = quote.vat_rate ?? 21;
    const vatCents = Math.round(subtotalCents * (vatRate / 100));
    const totalCents = subtotalCents + vatCents;

    const { error: insErr } = await supabase.from("invoices").insert({
      quote_id: quote.id,
      number: num as string,
      subtotal_cents: subtotalCents,
      vat_rate: vatRate,
      total_cents: totalCents,
    });

    if (insErr) {
      setError(insErr.message);
      setCreating(false);
      return;
    }

    setCreating(false);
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

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href={`/leads/${leadId}`}
        className="text-sm text-muted hover:text-ink"
      >
        ← Quote
      </Link>

      <h1 className="mt-3 mb-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Invoice
      </h1>
      {lead && <p className="text-sm text-muted">{lead.name}</p>}

      {!quote || items.length === 0 ? (
        <Card className="mt-6 p-10 text-center">
          <p className="text-base font-medium text-ink">No quote yet</p>
          <p className="mt-1 text-sm text-muted">
            Add line items to the quote first.
          </p>
          <Link
            href={`/leads/${leadId}`}
            className="mt-4 inline-block text-sm font-semibold text-accent hover:underline"
          >
            Go to quote →
          </Link>
        </Card>
      ) : quote.status !== "accepted" ? (
        <Card className="mt-6 border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-900">
            The quote must be accepted before you can invoice.
          </p>
          <Link
            href={`/leads/${leadId}`}
            className="mt-2 inline-block text-sm font-semibold text-amber-900 underline"
          >
            Set it to accepted →
          </Link>
        </Card>
      ) : invoice ? (
        <Card className="mt-6 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Invoice number
          </p>
          <p className="num mt-1 text-2xl font-bold text-ink">{invoice.number}</p>
          <p className="mt-1 text-sm text-muted">
            Issued {new Date(invoice.issued_at).toLocaleDateString("nl-BE")}
          </p>

          <div className="mt-4 border-t border-line pt-3">
            <div className="flex justify-between text-sm text-muted">
              <span>Subtotal</span>
              <span className="num">{money(subtotal)}</span>
            </div>
            <div className="mt-1 flex justify-between text-sm text-muted">
              <span>VAT {quote.vat_rate}%</span>
              <span className="num">{money(vat)}</span>
            </div>
            <div className="mt-3 flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
              <span>Total</span>
              <span className="num">{money(total)}</span>
            </div>
          </div>

          <Button
            variant="secondary"
            className="mt-4 w-full"
            onClick={() => {
              const csv = invoicesToCsv([
                {
                  number: invoice.number,
                  issued_at: invoice.issued_at,
                  customer: lead?.name ?? "",
                  subtotal_cents: subtotal,
                  vat_rate: quote.vat_rate,
                  total_cents: total,
                },
              ]);
              downloadCsv(`invoice-${invoice.number}.csv`, csv);
            }}
          >
            Download CSV
          </Button>
        </Card>
      ) : (
        <Card className="mt-6 p-5">
          <p className="text-sm text-slate-600">
            This creates the final invoice. The number is assigned once and can
            never change — required by Belgian accounting rules.
          </p>
          <div className="mt-4 flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
            <span>Total</span>
            <span className="num">{money(total)}</span>
          </div>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          <Button onClick={createInvoice} disabled={creating} className="mt-4 w-full">
            {creating ? "Creating…" : `Create invoice · ${money(total)}`}
          </Button>
        </Card>
      )}
    </main>
  );
}
