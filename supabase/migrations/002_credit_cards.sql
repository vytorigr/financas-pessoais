-- Credit Cards (faturas)
create table credit_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  invoice_amount numeric(12,2) not null default 0,
  created_at timestamptz default now()
);

alter table credit_cards enable row level security;

create policy "Users can manage their own credit cards"
  on credit_cards for all
  using (auth.uid() = user_id);
