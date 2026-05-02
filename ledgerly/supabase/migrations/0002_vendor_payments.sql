-- Tracks which months a vendor has been paid.
-- One row per (vendor_id, month). Presence of row = paid; absence = unpaid.

create table vendor_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  vendor_id uuid not null references vendors(id) on delete cascade,
  month date not null,
  paid_at timestamptz not null default now(),
  unique (vendor_id, month),
  constraint month_is_first_of_month check (extract(day from month) = 1)
);

create index vendor_payments_user_month_idx on vendor_payments (user_id, month);
create index vendor_payments_vendor_idx on vendor_payments (vendor_id);

alter table vendor_payments enable row level security;

create policy "vendor_payments_select_own" on vendor_payments
  for select using (auth.uid() = user_id);

create policy "vendor_payments_insert_own" on vendor_payments
  for insert with check (auth.uid() = user_id);

create policy "vendor_payments_delete_own" on vendor_payments
  for delete using (auth.uid() = user_id);
