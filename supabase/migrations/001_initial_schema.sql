-- Categories
create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  type text check (type in ('income', 'expense')) not null,
  color text default '#3b82f6',
  icon text default 'tag',
  created_at timestamptz default now()
);

-- Transactions
create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  category_id uuid references categories(id) on delete set null,
  type text check (type in ('income', 'expense')) not null,
  amount numeric(12,2) not null,
  description text not null,
  date date not null,
  notes text,
  created_at timestamptz default now()
);

-- Goals
create table goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  target_amount numeric(12,2) not null,
  current_amount numeric(12,2) default 0,
  deadline date,
  color text default '#10b981',
  created_at timestamptz default now()
);

-- Debts
create table debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  total_amount numeric(12,2) not null,
  remaining_amount numeric(12,2) not null,
  installments_total integer,
  installments_paid integer default 0,
  monthly_payment numeric(12,2),
  due_day integer check (due_day between 1 and 31),
  interest_rate numeric(5,2) default 0,
  is_paid boolean default false,
  created_at timestamptz default now()
);

-- Investments
create table investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  type text check (type in ('renda_fixa', 'renda_variavel', 'cripto', 'fundo', 'outros')) not null,
  invested_amount numeric(12,2) not null,
  current_value numeric(12,2) not null,
  monthly_contribution numeric(12,2) default 0,
  institution text,
  notes text,
  created_at timestamptz default now()
);

-- RLS Policies
alter table categories enable row level security;
alter table transactions enable row level security;
alter table goals enable row level security;
alter table debts enable row level security;
alter table investments enable row level security;

create policy "users see own categories" on categories for all using (auth.uid() = user_id);
create policy "users see own transactions" on transactions for all using (auth.uid() = user_id);
create policy "users see own goals" on goals for all using (auth.uid() = user_id);
create policy "users see own debts" on debts for all using (auth.uid() = user_id);
create policy "users see own investments" on investments for all using (auth.uid() = user_id);

-- Default categories function (call after user signs up)
create or replace function create_default_categories()
returns trigger language plpgsql security definer as $$
begin
  insert into categories (user_id, name, type, color, icon) values
    (new.id, 'Salário', 'income', '#10b981', 'briefcase'),
    (new.id, 'Freelance', 'income', '#3b82f6', 'laptop'),
    (new.id, 'Investimentos', 'income', '#f59e0b', 'trending-up'),
    (new.id, 'Outros', 'income', '#8b5cf6', 'plus'),
    (new.id, 'Alimentação', 'expense', '#ef4444', 'utensils'),
    (new.id, 'Transporte', 'expense', '#f97316', 'car'),
    (new.id, 'Moradia', 'expense', '#06b6d4', 'home'),
    (new.id, 'Saúde', 'expense', '#ec4899', 'heart'),
    (new.id, 'Lazer', 'expense', '#a855f7', 'smile'),
    (new.id, 'Educação', 'expense', '#14b8a6', 'book'),
    (new.id, 'Roupas', 'expense', '#f43f5e', 'shopping-bag'),
    (new.id, 'Outros', 'expense', '#6b7280', 'more-horizontal');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure create_default_categories();
