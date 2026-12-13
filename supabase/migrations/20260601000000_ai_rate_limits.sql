create table if not exists ai_rate_limits (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  request_count integer not null default 0,
  window_start  timestamptz not null default now()
);

-- Only the service role (Edge Function) may read or write this table
alter table ai_rate_limits enable row level security;
