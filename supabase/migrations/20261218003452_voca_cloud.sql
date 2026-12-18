-- Only opaque dataset keys, study preferences, card IDs, and ratings are synced.
create table public.voca_study_profiles (
  user_id uuid not null references auth.users(id) on delete cascade,
  dataset_key text not null check (dataset_key ~ '^[a-f0-9]{64}$'),
  revision uuid not null default gen_random_uuid(),
  profile jsonb not null check (
    jsonb_typeof(profile) = 'object' and
    profile ?& array['settings','sessions','bookmarks','active'] and
    profile - array['settings','sessions','bookmarks','active'] = '{}'::jsonb
  ),
  updated_at timestamptz not null default now(),
  primary key (user_id, dataset_key)
);

create table public.voca_review_events (
  user_id uuid not null,
  dataset_key text not null,
  seq bigint generated always as identity,
  session_id text not null check (session_id ~ '^[a-f0-9]{32}$'),
  word_id text not null check (word_id ~ '^[0-9]{4}$' and word_id between '0001' and '3000'),
  rating text not null check (rating in ('again','hard','good')),
  reviewed_at timestamptz not null,
  study_date date not null check (study_date = (reviewed_at at time zone 'Asia/Seoul')::date),
  primary key (user_id, dataset_key, session_id, word_id),
  foreign key (user_id, dataset_key) references public.voca_study_profiles on delete cascade
);
create index voca_review_order on public.voca_review_events(user_id, dataset_key, seq);

alter table public.voca_study_profiles enable row level security;
alter table public.voca_review_events enable row level security;
revoke all on public.voca_study_profiles, public.voca_review_events from public, anon, authenticated;
grant select, insert, update on public.voca_study_profiles to authenticated;
grant select, insert, delete on public.voca_review_events to authenticated;
create policy own_profile on public.voca_study_profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_reviews on public.voca_review_events for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- A single statement gives a consistent snapshot of the profile and ordered log.
create function public.read_voca_study(p_key text, p_since uuid default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select case when p.revision = p_since then jsonb_build_object('unchanged',true)
    else jsonb_build_object(
      'revision',p.revision, 'profile',p.profile,
      'events',coalesce((
        select jsonb_agg(jsonb_build_object(
          'id',e.session_id || ':' || e.word_id, 'wordId',e.word_id,
          'sessionId',e.session_id, 'rating',e.rating,
          'reviewedAt',to_char(e.reviewed_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
          'studyDate',to_char(e.study_date,'YYYY-MM-DD')
        ) order by e.seq)
        from public.voca_review_events e
        where e.user_id=p.user_id and e.dataset_key=p.dataset_key
      ),'[]'::jsonb)
    ) end
  from public.voca_study_profiles p where p.user_id=(select auth.uid()) and p.dataset_key=p_key
$$;

-- Optimistic locking keeps stale devices from overwriting progress. Restore and
-- reset are atomic with the log replacement. Normal writes only append one row.
create function public.save_voca_study(
  p_key text, p_expected uuid, p_profile jsonb, p_events jsonb, p_replace boolean
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  next_revision uuid;
begin
  if owner_id is null then raise sqlstate '42501' using message='Authentication required'; end if;
  if p_expected is null then
    insert into public.voca_study_profiles(user_id,dataset_key,profile)
    values(owner_id,p_key,p_profile) on conflict do nothing returning revision into next_revision;
  else
    update public.voca_study_profiles set profile=p_profile,revision=gen_random_uuid(),updated_at=now()
    where user_id=owner_id and dataset_key=p_key and revision=p_expected returning revision into next_revision;
  end if;
  if next_revision is null then raise sqlstate 'PT409' using message='Version conflict'; end if;
  if p_replace then
    delete from public.voca_review_events where user_id=owner_id and dataset_key=p_key;
  end if;
  insert into public.voca_review_events(user_id,dataset_key,session_id,word_id,rating,reviewed_at,study_date)
    select owner_id,p_key,item->>'sessionId',item->>'wordId',item->>'rating',
           (item->>'reviewedAt')::timestamptz,(item->>'studyDate')::date
    from jsonb_array_elements(p_events) with ordinality as log(item,idx) order by idx;
  return next_revision;
end;
$$;
revoke all on function public.read_voca_study(text,uuid) from public, anon, authenticated;
revoke all on function public.save_voca_study(text,uuid,jsonb,jsonb,boolean) from public, anon, authenticated;
grant execute on function public.read_voca_study(text,uuid) to authenticated;
grant execute on function public.save_voca_study(text,uuid,jsonb,jsonb,boolean) to authenticated;
