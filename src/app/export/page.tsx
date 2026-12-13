"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Button, Card, money } from "@/components/ui";
import { invoicesToCsv, downloadCsv } from "@/lib/csv";

type Row = {
  number: string;
  issued_at: string;
  subtotal_cents: number;
  vat_rate: number;
  total_cents: number;
  quotes: { leads: { name: string } | null } | null;
};

export default function ExportPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("invoices")
        .select(
          "number, issued_at, subtotal_cents, vat_rate, total_cents, quotes(leads(name))"
        )
        .order("issued_at");
      setRows((data as unknown as Row[]) ?? []);
      setLoading(false);
    }
    load();
  }, []);

  const years = Array.from(
    new Set(rows.map((r) => new Date(r.issued_at).getFullYear().toString()))
  ).sort((a, b) => b.localeCompare(a));

  const filtered = rows.filter(
    (r) => new Date(r.issued_at).getFullYear().toString() === year
  );

  const totalCents = filtered.reduce((s, r) => s + r.total_cents, 0);

  function exportYear() {
    const csv = invoicesToCsv(
      filtered.map((r) => ({
        number: r.number,
        issued_at: r.issued_at,
        customer: r.quotes?.leads?.name ?? "",
        subtotal_cents: r.subtotal_cents,
        vat_rate: r.vat_rate,
        total_cents: r.total_cents,
      }))
    );
    downloadCsv(`invoices-${year}.csv`, csv);
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Export
      </h1>
      <p className="mb-6 text-sm text-muted">
        Send your bookkeeper a CSV per year.
      </p>

      {loading ? (
        <p className="text-muted">Loading…</p>
      ) : rows.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-base font-medium text-ink">No invoices yet</p>
          <p className="mt-1 text-sm text-muted">
            Create an invoice from an accepted quote first.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4">
          <Card className="p-4 sm:p-5">
            <label className="grid gap-1">
              <span className="text-xs font-medium text-muted">Year</span>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-base text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>

            <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
              <span className="text-sm text-muted">
                {filtered.length} invoice{filtered.length === 1 ? "" : "s"}
              </span>
              <span className="num text-base font-bold text-ink">
                {money(totalCents)}
              </span>
            </div>

            <Button
              onClick={exportYear}
              disabled={filtered.length === 0}
              className="mt-4 w-full"
            >
              Download {year} CSV
            </Button>
          </Card>

          <Card className="divide-y divide-line">
            {filtered.map((r) => (
              <div
                key={r.number}
                className="flex items-center justify-between gap-3 p-3"
              >
                <div className="min-w-0">
                  <p className="num text-sm font-semibold text-ink">
                    {r.number}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {r.quotes?.leads?.name ?? "Unknown"} ·{" "}
                    {new Date(r.issued_at).toLocaleDateString("nl-BE")}
                  </p>
                </div>
                <span className="num shrink-0 text-sm font-semibold text-ink">
                  {money(r.total_cents)}
                </span>
              </div>
            ))}
          </Card>
        </div>
      )}

      <Link href="/" className="mt-6 inline-block text-sm text-muted hover:text-ink">
        ← Leads
      </Link>
    </main>
  );
}
