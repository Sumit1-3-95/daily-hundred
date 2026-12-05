-- 0018: profile photos, supplements per day, richer cheers. Safe to run again. Run after 0017.

-- your photo (Settings or onboarding); your partner sees it on Together
alter table public.profiles add column if not exists avatar_url text;

-- which supplements you took that day (ids like 'vitd', 'omega3', or 'c:<name>' for your own)
alter table public.day_logs add column if not exists supps text[] not null default '{}';

-- partner_info now also returns the partner's photo
drop function if exists public.partner_info();
create function public.partner_info() returns table (id uuid, name text, avatar_url text)
language sql security definer set search_path = public stable as $$
  select me.partner_id, coalesce(p.name, me.prefs->>'demo_partner_name', 'Partner'), p.avatar_url
  from profiles me left join profiles p on p.id = me.partner_id
  where me.id = auth.uid() and me.partner_id is not null;
$$;
grant execute on function public.partner_info() to authenticated;
