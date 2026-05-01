-- Ledgerly Phase 1 schema: vendors table only.
-- Bills table is added in Phase 2.

create type space_t as enum ('office', 'home');
create type cadence_t as enum ('monthly', 'quarterly', 'semi_annual', 'annual', 'custom');
create type payment_method_t as enum ('bill_dot_com', 'mailed_check', 'credit_card', 'ach_auto_deduct');

create table vendors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  space space_t not null,
  name text not null check (length(trim(name)) > 0),
  cadence cadence_t not null default 'monthly',
  due_months int[] not null default '{1,2,3,4,5,6,7,8,9,10,11,12}',
  default_amount numeric(12,2),
  default_due_day int not null check (default_due_day between 1 and 31),
  default_payment_method payment_method_t not null,
  is_active bool not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint due_months_valid check (
    array_length(due_months, 1) between 1 and 12
    and 1 <= all(due_months)
    and 12 >= all(due_months)
  )
);

create index vendors_user_space_active_idx on vendors (user_id, space, is_active);

-- Auto-update updated_at on row update
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger vendors_updated_at
before update on vendors
for each row execute procedure set_updated_at();

-- Row-Level Security: each user sees only their own rows.
alter table vendors enable row level security;

create policy "vendors_select_own" on vendors
  for select using (auth.uid() = user_id);

create policy "vendors_insert_own" on vendors
  for insert with check (auth.uid() = user_id);

create policy "vendors_update_own" on vendors
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "vendors_delete_own" on vendors
  for delete using (auth.uid() = user_id);
