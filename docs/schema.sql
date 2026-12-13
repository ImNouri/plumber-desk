-- Plumber Desk schema
-- Run this in the Supabase SQL editor on a fresh project.

create table leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  address text,
  description text,
  created_at timestamptz not null default now(),
  owner_id uuid not null default auth.uid()
);

create table quotes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'accepted')),
  vat_rate integer not null default 21,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

create table quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references quotes(id) on delete cascade,
  description text not null,
  qty integer not null default 1,
  unit_price_cents integer not null default 0,
  created_at timestamptz not null default now()
);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references quotes(id) on delete cascade,
  number text not null unique,
  issued_at timestamptz not null default now(),
  status text not null default 'issued'
    check (status in ('issued', 'paid')),
  invoice_year integer not null default extract(year from now())::int,
  subtotal_cents integer not null default 0,
  vat_rate integer not null default 21,
  total_cents integer not null default 0
);

create unique index invoices_quote_id_key on invoices (quote_id);
create index leads_owner_idx on leads (owner_id);

create sequence invoice_number_seq start 1;

create or replace function next_invoice_number()
returns text
language sql
as $$
  select to_char(now(), 'YYYY') || '-' ||
    lpad(nextval('invoice_number_seq')::text, 4, '0');
$$;

grant usage, select on sequence invoice_number_seq to anon, authenticated;
grant execute on function next_invoice_number() to anon, authenticated;

alter table leads enable row level security;
alter table quotes enable row level security;
alter table quote_items enable row level security;
alter table invoices enable row level security;

create policy "owner all leads" on leads
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "owner all quotes" on quotes
  for all to authenticated
  using (exists (
    select 1 from leads
    where leads.id = quotes.lead_id and leads.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from leads
    where leads.id = quotes.lead_id and leads.owner_id = auth.uid()
  ));

create policy "owner all quote_items" on quote_items
  for all to authenticated
  using (exists (
    select 1 from quotes
    join leads on leads.id = quotes.lead_id
    where quotes.id = quote_items.quote_id and leads.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from quotes
    join leads on leads.id = quotes.lead_id
    where quotes.id = quote_items.quote_id and leads.owner_id = auth.uid()
  ));

create policy "owner all invoices" on invoices
  for all to authenticated
  using (exists (
    select 1 from quotes
    join leads on leads.id = quotes.lead_id
    where quotes.id = invoices.quote_id and leads.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from quotes
    join leads on leads.id = quotes.lead_id
    where quotes.id = invoices.quote_id and leads.owner_id = auth.uid()
  ));
