-- 0017: lighter new accounts + onboarding. Safe to run again. Run after 0016.
--  * New accounts start empty: no habits, lists or nudges copied from Sumit's setup.
--    The in-app onboarding asks for targets, habits and workouts and creates them.
--  * Existing accounts with history are marked as already set up, so they never see onboarding.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name, targets, prefs) values (new.id, nullif(new.raw_user_meta_data->>'name', ''),
    '{"bmr":1500,"deficit":0,"workoutMin":30,"protein":80,"kcal":2000,"water":2500,"sleep":7.5,"activeKcal":250,"steps":8000}',
    jsonb_build_object('onboarded', false));
  perform seed_regular_foods(new.id);
  insert into workout_types (user_id, name, area, kcal_per_min) values
    (new.id,'Walk','Cardio',5),(new.id,'Run','Cardio',11),(new.id,'Strength training','Full body',6),(new.id,'Yoga','Mobility',4);
  return new;
end $$;

-- new accounts don't get the Alcohol / Smoking trackers by default
drop trigger if exists profile_avoid_tasks on public.profiles;

-- accounts that already have a few days of history are set up
update profiles p set prefs = coalesce(p.prefs, '{}'::jsonb) || '{"onboarded":true}'::jsonb
where not (coalesce(p.prefs, '{}'::jsonb) ? 'onboarded')
  and (select count(distinct day) from day_logs d where d.user_id = p.id) >= 3;
