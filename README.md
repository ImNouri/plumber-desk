# Plumber Desk

Quotes and invoices for small plumbing businesses in Belgium.

A plumber opens it on their phone, adds a customer, builds a quote from line
items, marks it accepted, and turns it into a numbered invoice. At the end of
the year they download a CSV their bookkeeper can open in Excel.

Live: https://plumber-desk.vercel.app

![Leads list](docs/leads.png)
![Invoice](docs/invoice.png)

## Why this exists

Small trade businesses in Belgium do this on paper or in a spreadsheet, then
spend an evening a month retyping numbers into something an accountant will
accept. The annoying part is not the typing - it is that an invoice must be
sequential, must never reuse a number, and must match what was actually
quoted. Spreadsheets get that wrong quietly.

## What it does

- Leads - name, phone, address, job notes. Editable, deletable.
- Quotes - line items with quantity and unit price, VAT at 21%. Quantities and
  prices editable after saving, lines removable.
- Invoices - created only from an accepted quote. The number comes from a
  Postgres sequence, is assigned once, and cannot change.
- Export - CSV per year, semicolon separated with a UTF-8 BOM so it opens
  correctly in Belgian Excel.

## How it is built

Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS 4, Supabase
(Postgres + Auth + RLS), deployed on Vercel.

### Data model

leads -> quotes -> quote_items
                \-> invoices

Money is stored in integer cents, never floats. invoices also stores
subtotal_cents, vat_rate and total_cents copied at creation time, so editing a
quote later cannot silently change an invoice that was already issued.

### Why the invoice number comes from a sequence

Reading the highest number and adding one is a race: two invoices created in
the same second get the same number, which is an accounting violation. Instead
Postgres assigns it:

    create sequence invoice_number_seq start 1;

    create or replace function next_invoice_number()
    returns text language sql as $$
      select to_char(now(), 'YYYY') || '-' ||
        lpad(nextval('invoice_number_seq')::text, 4, '0');
    $$;

Postgres guarantees uniqueness here, regardless of concurrency.

### Access control

Everything is scoped to one owner. leads carries owner_id uuid default
auth.uid(); the other three tables inherit ownership through the foreign key
chain:

- quotes -> its lead's owner_id
- quote_items -> its quote's lead's owner_id
- invoices -> its quote's lead's owner_id

Row-level security is enabled on all four tables and every policy is
to authenticated with owner_id = auth.uid(). A logged-in user cannot read
another user's rows, even with a valid session.

One thing worth knowing: this uses grant usage on sequence separately from
table grants. Sequences are separate objects in Postgres, so table permission
does not imply sequence permission.

## Deliberately not built

- Peppol / e-invoicing. Belgium is moving toward mandatory structured
  e-invoicing, but that is a whole integration and it is not what a one-person
  plumbing business needs on day one.
- PDF invoices. CSV covers the bookkeeper. A PDF is a design problem more than
  an engineering one.
- PDF or photo import. The interesting version of this product is a photo of a
  handwritten devis becoming line items. That is the next thing, not this
  thing - a broken core flow with AI on top is worse than a working flow
  without it.
- Multiple users per business. One plumber, one account. Staff accounts need
  roles and permissions, which is a different schema.

## Running it locally

    npm install

Create .env.local with:

    NEXT_PUBLIC_SUPABASE_URL=your-project-url
    NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

Run the SQL in docs/schema.sql, then:

    npm run dev

## Checks

    npx tsc --noEmit
    npm run build

## Licence

AGPL-3.0
