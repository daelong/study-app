-- Count attempts before contacting Ollama. No prompts or responses are logged.
create table voca_private.example_usage (
  user_id uuid primary key references auth.users on delete cascade,
  study_day date not null,
  attempts smallint not null check (attempts between 1 and 50)
);
alter table voca_private.example_usage enable row level security;
revoke all on voca_private.example_usage from public, anon, authenticated;

create function voca_private.reserve_example() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := voca_private.member();
  today date := (now() at time zone 'Asia/Seoul')::date;
begin
  insert into voca_private.example_usage as usage(user_id, study_day, attempts)
    values(me, today, 1)
  on conflict (user_id) do update
    set study_day = today,
        attempts = case when usage.study_day < today then 1 else usage.attempts + 1 end
    where usage.study_day < today or (usage.study_day = today and usage.attempts < 50);
  return found;
end $$;

create function public.reserve_voca_example() returns boolean
language sql security invoker set search_path = '' as $$
  select voca_private.reserve_example()
$$;
revoke all on function voca_private.reserve_example(), public.reserve_voca_example()
  from public, anon, authenticated;
grant execute on function voca_private.reserve_example(), public.reserve_voca_example()
  to authenticated;
notify pgrst, 'reload schema';
