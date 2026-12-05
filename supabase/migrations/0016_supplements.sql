-- 0016: a "Supplements" habit for Sumit (tick it each day; Health → Overview shows the streak). Safe to run again.
insert into public.tasks (user_id, name, type, weight, days, sort, image_url)
select u.id, 'Supplements', 'check', 1, '{0,1,2,3,4,5,6}', 42, '/art/supplements.svg'
from auth.users u
where u.email = 'sumit.sharma.na08@gmail.com'
  and not exists (select 1 from public.tasks t where t.user_id = u.id and not t.archived and t.name ilike 'supplement%');
