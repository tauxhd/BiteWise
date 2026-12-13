-- Extend profiles with health data
alter table profiles
  add column if not exists weight_kg        numeric,
  add column if not exists height_cm        numeric,
  add column if not exists target_weight_kg numeric,
  add column if not exists fitness_goal     text default 'maintain',
  add column if not exists activity_level   text default 'moderate',
  add column if not exists diet_type        text default 'balanced',
  add column if not exists allergies        text[] default '{}';

-- Meal plans
create table if not exists meal_plans (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  plan       jsonb not null,
  created_at timestamptz default now(),
  unique (user_id, week_start)
);

alter table meal_plans enable row level security;
drop policy if exists "Users read own meal plans" on meal_plans;
create policy "Users read own meal plans" on meal_plans
  for select using (auth.uid() = user_id);

-- Grocery lists
create table if not exists grocery_lists (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  meal_plan_id uuid not null references meal_plans(id) on delete cascade,
  items        jsonb not null,
  created_at   timestamptz default now(),
  unique (user_id, meal_plan_id)
);

alter table grocery_lists enable row level security;
drop policy if exists "Users read own grocery lists"   on grocery_lists;
drop policy if exists "Users update own grocery lists" on grocery_lists;
create policy "Users read own grocery lists" on grocery_lists
  for select using (auth.uid() = user_id);
create policy "Users update own grocery lists" on grocery_lists
  for update using (auth.uid() = user_id);
