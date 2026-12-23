create table public.open_door_inquiries (
  id uuid primary key,
  kind text not null check (kind in ('contact', 'volunteer')),
  name text not null,
  email text not null,
  phone text,
  reason text,
  interest text,
  availability text,
  message text not null,
  notification_status text not null default 'unconfigured'
    check (notification_status in ('unconfigured', 'pending', 'sent', 'failed')),
  created_at timestamptz not null default now()
);

create table public.open_door_rate_limits (
  bucket text not null,
  window_start timestamptz not null,
  attempts integer not null check (attempts > 0),
  primary key (bucket, window_start)
);

create index open_door_rate_limits_window_idx on public.open_door_rate_limits (window_start);

alter table public.open_door_inquiries enable row level security;
alter table public.open_door_rate_limits enable row level security;

revoke all on public.open_door_inquiries, public.open_door_rate_limits from public, anon, authenticated;
grant select, insert, update on public.open_door_inquiries to service_role;
grant select, insert, update, delete on public.open_door_rate_limits to service_role;

create function public.open_door_consume_limit(bucket_key text, max_attempts integer)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  updated_attempts integer;
begin
  delete from public.open_door_rate_limits
  where window_start < now() - interval '2 hours';

  insert into public.open_door_rate_limits (bucket, window_start, attempts)
  values (bucket_key, date_trunc('hour', now()), 1)
  on conflict (bucket, window_start) do update
  set attempts = open_door_rate_limits.attempts + 1
  where open_door_rate_limits.attempts < max_attempts
  returning attempts into updated_attempts;

  return updated_attempts is not null;
end;
$$;

revoke all on function public.open_door_consume_limit(text, integer) from public, anon, authenticated;
grant execute on function public.open_door_consume_limit(text, integer) to service_role;
