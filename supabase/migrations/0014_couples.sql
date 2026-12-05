-- 0014: couples mode + phone sign-in. Safe to run again. Run after 0013.
--  * Phone + PIN accounts (phone number stored as <digits>@phone.daily100.app, PIN is the password).
--  * Pair two accounts with an invite code. Each person picks which habits their partner can see.
--  * What a partner sees is only a daily summary per shared habit (done or not, a short line), never raw data.
--  * Together habits: one weekly goal you fill as a team. Daily race. Cheers.

-- ---------- phone sign-ups are allowed (the invite list still applies to email sign-ups) ----------
create or replace function public.check_allowed_email()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) like '%@phone.daily100.app' then return new; end if;
  if exists (select 1 from allowed_emails)
     and not exists (select 1 from allowed_emails where lower(email) = lower(new.email)) then
    raise exception 'This email has not been invited to Daily Hundred';
  end if;
  return new;
end $$;

-- ---------- pairing ----------
alter table public.profiles add column if not exists partner_id uuid;
alter table public.profiles add column if not exists invite_code text;
create unique index if not exists profiles_invite_code on public.profiles (invite_code) where invite_code is not null;
alter table public.tasks add column if not exists shared boolean not null default true;

create or replace function public.my_invite_code() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  select invite_code into c from profiles where id = auth.uid();
  if c is null then
    loop
      c := upper(translate(substr(md5(random()::text || clock_timestamp()::text), 1, 6), '01', 'XY'));
      begin
        update profiles set invite_code = c where id = auth.uid();
        exit;
      exception when unique_violation then null;
      end;
    end loop;
  end if;
  return c;
end $$;

create or replace function public.pair_with(code text) returns text
language plpgsql security definer set search_path = public as $$
declare other uuid; nm text;
begin
  select id, name into other, nm from profiles where invite_code = upper(trim(code));
  if other is null then raise exception 'No one has that code'; end if;
  if other = auth.uid() then raise exception 'That is your own code'; end if;
  update profiles set partner_id = null where partner_id in (auth.uid(), other);
  update profiles set partner_id = other where id = auth.uid();
  update profiles set partner_id = auth.uid() where id = other;
  return coalesce(nm, 'your partner');
end $$;

create or replace function public.unpair() returns void
language plpgsql security definer set search_path = public as $$
begin
  update profiles set partner_id = null where id = auth.uid() or partner_id = auth.uid();
end $$;

-- name of my partner (the only profile field a partner can read)
create or replace function public.partner_info() returns table (id uuid, name text)
language sql security definer set search_path = public stable as $$
  select me.partner_id, coalesce(p.name, me.prefs->>'demo_partner_name', 'Partner')
  from profiles me left join profiles p on p.id = me.partner_id
  where me.id = auth.uid() and me.partner_id is not null;
$$;

-- is this user my partner?
create or replace function public.is_partner(u uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from profiles where id = auth.uid() and partner_id = u);
$$;

-- ---------- what a partner can see: a daily summary per shared habit, and the day score ----------
create table if not exists public.habit_days (
  user_id uuid not null,
  day date not null,
  task_id uuid not null,
  team_id uuid,
  name text not null,
  art text,
  credit numeric not null default 0,
  line text,
  updated_at timestamptz not null default now(),
  primary key (user_id, day, task_id)
);
create table if not exists public.daily_scores (
  user_id uuid not null,
  day date not null,
  score numeric not null default 0,
  done int not null default 0,
  total int not null default 0,
  finished_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.habit_days enable row level security;
alter table public.daily_scores enable row level security;
drop policy if exists "own rows" on public.habit_days;
drop policy if exists "partner reads" on public.habit_days;
create policy "own rows" on public.habit_days for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "partner reads" on public.habit_days for select using (public.is_partner(user_id));
drop policy if exists "own rows" on public.daily_scores;
drop policy if exists "partner reads" on public.daily_scores;
create policy "own rows" on public.daily_scores for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "partner reads" on public.daily_scores for select using (public.is_partner(user_id));

-- ---------- together habits ----------
create table if not exists public.team_habits (
  id uuid primary key default gen_random_uuid(),
  members uuid[] not null,
  created_by uuid not null default auth.uid(),
  title text not null,
  art text,
  weekly_target int not null default 10,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.team_habits enable row level security;
drop policy if exists "members" on public.team_habits;
create policy "members" on public.team_habits for all using (auth.uid() = any(members)) with check (auth.uid() = any(members));
alter table public.tasks add column if not exists team_id uuid references public.team_habits(id) on delete set null;

-- ---------- cheers: high-fives and gentle nudges ----------
create table if not exists public.cheers (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null default auth.uid(),
  to_id uuid not null,
  kind text not null default 'clap',
  text text,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
alter table public.cheers enable row level security;
drop policy if exists "see mine" on public.cheers;
drop policy if exists "send to partner" on public.cheers;
drop policy if exists "mark seen" on public.cheers;
create policy "see mine" on public.cheers for select using (auth.uid() in (from_id, to_id));
create policy "send to partner" on public.cheers for insert with check (from_id = auth.uid() and public.is_partner(to_id));
create policy "mark seen" on public.cheers for update using (to_id = auth.uid());

-- ---------- demo: give the demo account a partner (Meera) with 30 days of her own ----------
create or replace function public.seed_demo_partner() returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  mid uuid := '00000000-0000-4000-8000-00000000da01';
  today date := (now() at time zone 'Asia/Kolkata')::date;
  team uuid; my_read uuid;
  i int; k date; r float;
begin
  if uid is null or not exists (select 1 from auth.users where id = uid and lower(email) = 'demo@daily100.app') then
    raise exception 'demo only';
  end if;
  delete from habit_days where user_id = mid;
  delete from daily_scores where user_id = mid;
  delete from cheers where from_id = mid or to_id = mid;
  delete from team_habits where mid = any(members);
  update profiles set partner_id = mid, prefs = coalesce(prefs, '{}'::jsonb) || '{"demo_partner_name":"Meera"}'::jsonb where id = uid;

  insert into team_habits (members, created_by, title, art, weekly_target, created_at)
    values (array[uid, mid], uid, 'Read together', '/art/read.svg', 10, now() - interval '20 days') returning id into team;
  select id into my_read from tasks where user_id = uid and type = 'number' and name ilike 'read%' and not archived limit 1;
  update tasks set team_id = team where id = my_read;

  for i in 0..30 loop
    k := today - i;
    r := ((i * 37) % 100) / 100.0;
    insert into habit_days (user_id, day, task_id, team_id, name, art, credit, line) values
      (mid, k, '00000000-0000-4000-8000-0000000000a1', null, 'Yoga 20 min', '/art/meditate.svg', case when i = 0 then 0 when r < .8 then 1 else 0 end, '20 min'),
      (mid, k, '00000000-0000-4000-8000-0000000000a2', null, 'Drink 2.5 L water', '/art/water.svg', case when i = 0 then .6 when r < .7 then 1 else .7 end, case when i = 0 then '1.5 of 2.5 L' else null end),
      (mid, k, '00000000-0000-4000-8000-0000000000a3', team, 'Read 20 pages', '/art/read.svg', case when i = 0 then 1 when (i * 13) % 10 < 7 then 1 else .4 end, case when i = 0 then '22 pages' else null end),
      (mid, k, '00000000-0000-4000-8000-0000000000a4', null, '8,000 steps', '/art/steps.svg', case when i = 0 then .45 when r > .25 then 1 else .6 end, case when i = 0 then '3,600 steps' else null end),
      (mid, k, '00000000-0000-4000-8000-0000000000a5', null, 'No sugar', '/art/plant.svg', case when i = 0 then 1 when r < .6 then 1 else 0 end, null);
    insert into daily_scores (user_id, day, score, done, total, finished_at)
    select mid, k, round(avg(credit), 3), count(*) filter (where credit >= 1), count(*),
           case when bool_and(credit >= 1) then (k + time '20:40')::timestamp at time zone 'Asia/Kolkata' end
    from habit_days where user_id = mid and day = k;
  end loop;

  insert into cheers (from_id, to_id, kind, text, created_at) values
    (mid, uid, 'clap', 'Proud of you for the 7-day water streak!', now() - interval '3 hours'),
    (mid, uid, 'nudge', 'Reading tonight? I''m on chapter 6.', now() - interval '40 minutes');
end $$;
revoke all on function public.seed_demo_partner() from public;
grant execute on function public.seed_demo_partner() to authenticated;
grant execute on function public.my_invite_code(), public.pair_with(text), public.unpair(), public.partner_info(), public.is_partner(uuid) to authenticated;
