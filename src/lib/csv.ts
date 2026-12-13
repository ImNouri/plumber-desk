type Row = {
  number: string;
  issued_at: string;
  customer: string;
  subtotal_cents: number;
  vat_rate: number;
  total_cents: number;
};

function eur(cents: number) {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function esc(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function invoicesToCsv(rows: Row[]) {
  const header = [
    "Invoice number",
    "Issue date",
    "Customer",
    "Subtotal (EUR)",
    "VAT %",
    "Total (EUR)",
  ].join(";");

  const lines = rows.map((r) =>
    [
      esc(r.number),
      esc(new Date(r.issued_at).toLocaleDateString("nl-BE")),
      esc(r.customer),
      eur(r.subtotal_cents),
      String(r.vat_rate),
      eur(r.total_cents),
    ].join(";")
  );

  return "\uFEFF" + [header, ...lines].join("\r\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
