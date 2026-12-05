-- 0015: strength log (exercise sets, personal bests) and health check-ups (any test type, on a schedule). Safe to run again.

-- ---------- sets: exercise, weight × reps, how many sets ----------
create table if not exists public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  workout_id uuid references public.workouts(id) on delete set null,
  exercise text not null,
  weight numeric not null default 0,      -- kg (0 = bodyweight)
  reps int not null default 0,
  sets int not null default 1,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists workout_sets_user on public.workout_sets (user_id, exercise, day);
alter table public.workout_sets enable row level security;
drop policy if exists "own rows" on public.workout_sets;
create policy "own rows" on public.workout_sets for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- check-ups: blood pressure, eye, dental, full body … (InBody and blood keep their own tables) ----------
create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null,                     -- inbody | blood | bp | eye | dental | fullbody | other
  date date not null,
  vals jsonb not null default '{}',       -- {"sys":122,"dia":80} etc.
  note text,
  created_at timestamptz not null default now()
);
create index if not exists health_records_user on public.health_records (user_id, type, date);
alter table public.health_records enable row level security;
drop policy if exists "own rows" on public.health_records;
create policy "own rows" on public.health_records for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- the schedule lives in profiles.prefs.checkups: {"blood":{"every":6,"next":"2027-01-10"}, …}

-- ---------- demo: strength sets and check-ups for the demo account ----------
create or replace function public.seed_demo_extra() returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Kolkata')::date;
  i int; j int;
  ex text[] := array['Bench press','Squat','Lat pulldown','Shoulder press','Romanian deadlift'];
  w0 numeric[] := array[40,50,35,14,45];
  r0 int[] := array[8,8,10,10,10];
begin
  if uid is null or not exists (select 1 from auth.users where id = uid and lower(email) = 'demo@daily100.app') then raise exception 'demo only'; end if;
  delete from workout_sets where user_id = uid;
  delete from health_records where user_id = uid;
  delete from blood_results where user_id = uid;
  for i in reverse 26..1 by 2 loop
    for j in 1..5 loop
      if (i + j) % 3 <> 0 then
        insert into workout_sets (user_id, day, exercise, weight, reps, sets)
        values (uid, today - i, ex[j], w0[j] + floor((26 - i) / 6) * 2.5, r0[j] + ((i + j) % 3), 3);
      end if;
    end loop;
  end loop;
  insert into health_records (user_id, type, date, vals, note) values
    (uid, 'bp', today - 40, '{"sys":128,"dia":84,"pulse":72}', null),
    (uid, 'bp', today - 9, '{"sys":122,"dia":80,"pulse":68}', null),
    (uid, 'dental', today - 170, '{}', 'Cleaning, all fine');
  insert into blood_results (user_id, date, name, value, unit)
  select uid, today - x.ago, x.n, x.v, x.u from (values
    (200,'HbA1c',5.9,'%'),(20,'HbA1c',5.6,'%'),(200,'LDL',132,'mg/dL'),(20,'LDL',118,'mg/dL'),(200,'HDL',41,'mg/dL'),(20,'HDL',45,'mg/dL'),
    (200,'Triglycerides',168,'mg/dL'),(20,'Triglycerides',139,'mg/dL'),(200,'Vitamin D',18,'ng/mL'),(20,'Vitamin D',31,'ng/mL'),
    (200,'Vitamin B12',260,'pg/mL'),(20,'Vitamin B12',340,'pg/mL'),(20,'TSH',2.3,'µIU/mL')) as x(ago, n, v, u);
  insert into body_scans (user_id, date, source, weight, pbf, fat_mass, smm, visceral, whr, bmr, score, seg)
  select uid, today - 33, 'InBody 270', 79.2, 26.4, 20.9, 32.0, 9, 0.95, 1610, 70, '{"la":1.3,"ra":1.2,"tr":11.2,"ll":2.9,"rl":2.9}'
  where not exists (select 1 from body_scans where user_id = uid);
end $$;
revoke all on function public.seed_demo_extra() from public;
grant execute on function public.seed_demo_extra() to authenticated;
