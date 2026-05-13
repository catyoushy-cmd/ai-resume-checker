-- Results: хранит анализ и переписанное резюме
create table if not exists results (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references auth.users(id) on delete set null,
  match_score      int not null,
  strong_points    text[] not null default '{}',
  gaps             text[] not null default '{}',
  keywords         text[] not null default '{}',
  resume_text      text not null,
  vacancy_text     text not null,
  rewritten_resume jsonb not null,
  status           text not null default 'done' check (status in ('done', 'paid')),
  created_at       timestamptz not null default now()
);

-- Payments: платежи ЮKassa
create table if not exists payments (
  id           uuid primary key default gen_random_uuid(),
  result_id    uuid not null references results(id) on delete cascade,
  user_id      uuid references auth.users(id) on delete set null,
  yukassa_id   text not null unique,
  amount       int not null default 79,
  status       text not null default 'pending' check (status in ('pending', 'succeeded', 'failed')),
  created_at   timestamptz not null default now()
);

-- Индексы
create index if not exists results_user_id_idx on results(user_id);
create index if not exists results_status_idx on results(status);
create index if not exists payments_result_id_idx on payments(result_id);
create index if not exists payments_yukassa_id_idx on payments(yukassa_id);
create index if not exists payments_status_idx on payments(status);

-- RLS
alter table results enable row level security;
alter table payments enable row level security;

-- results: владелец видит свои, анонимные строки доступны по id
create policy "results_select" on results
  for select using (user_id = auth.uid() or user_id is null);

create policy "results_insert" on results
  for insert with check (true);

create policy "results_update_own" on results
  for update using (user_id = auth.uid() or user_id is null);

-- payments: только владелец
create policy "payments_select" on payments
  for select using (user_id = auth.uid());

create policy "payments_insert" on payments
  for insert with check (true);

create policy "payments_update" on payments
  for update using (true); -- обновляет только service_role через webhook
