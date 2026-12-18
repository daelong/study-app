-- Single authenticated course. The allowlist and the active edition are never
-- chosen from a request claim, email domain or first-signup heuristic.
create schema voca_private;
revoke all on schema voca_private from public, anon, authenticated;
grant usage on schema voca_private to authenticated;

create table voca_private.admins (
  user_id uuid primary key references auth.users on delete cascade
);
create table voca_private.editions (
  dataset_key text primary key check (dataset_key ~ '^[a-f0-9]{64}$'),
  dataset jsonb not null check ((
    dataset->'schemaVersion' = '1'::jsonb and dataset->>'datasetId' <> 'sample'
    and dataset->>'sourceSha256' ~ '^[a-f0-9]{64}$'
    and jsonb_array_length(dataset->'words')=3000
    and length(dataset->>'title') between 1 and 300
    and octet_length(dataset::text) <= 4500000
  ) is true),
  title text generated always as (dataset->>'title') stored,
  seed bytea not null default extensions.gen_random_bytes(32),
  created_at timestamptz not null default now()
);
create table voca_private.course (
  slug text primary key check(slug='grade9'),
  dataset_key text not null references voca_private.editions
);

-- Quarantine the old private imports, including every legacy write path.
-- Existing accounts keep their original study profile and immutable book key.
revoke all on public.voca_books, public.voca_active_books, public.voca_review_events,
  public.voca_study_profiles from public, anon, authenticated;
revoke all on function public.read_voca_books(text), public.open_voca_book(text,jsonb),
  public.read_voca_study(text,uuid), public.save_voca_study(text,uuid,jsonb,jsonb,boolean)
  from public, anon, authenticated;
alter table public.voca_study_profiles drop constraint voca_profile_book,
  add column track bigint generated always as identity unique,
  add column base bigint not null default 0,
  add column tip bigint not null default 0;

-- One immutable session id per group. Positions preserve ordering even when
-- users alternate between new cards, bookmarks and review in a single day.
create table voca_private.ratings (
  track bigint not null references public.voca_study_profiles(track) on delete cascade,
  session_id uuid not null,
  study_day date not null,
  positions bigint[] not null,
  words smallint[] not null,
  grades smallint[] not null,
  times_ms bigint[] not null,
  primary key(track,session_id),
  check(cardinality(words) between 1 and 3000
    and cardinality(words)=cardinality(grades)
    and cardinality(words)=cardinality(times_ms)
    and cardinality(words)=cardinality(positions))
);
-- The original table remains a read-restricted migration backup.
with ordered as (
  select p.track, e.*, row_number() over(partition by p.track order by e.seq) as pos
  from public.voca_review_events e join public.voca_study_profiles p using(user_id,dataset_key)
)
insert into voca_private.ratings
select track,session_id::uuid,min(study_date),array_agg(pos order by pos),
  array_agg(word_id::smallint order by pos),
  array_agg((case rating when 'again' then 0 when 'hard' then 1 else 2 end)::smallint order by pos),
  array_agg((extract(epoch from reviewed_at)*1000)::bigint order by pos)
from ordered group by track,session_id;
update public.voca_study_profiles p set tip=s.n, revision=gen_random_uuid()
from (select track,sum(cardinality(words)) n from voca_private.ratings group by track) s
where p.track=s.track;

alter table voca_private.admins enable row level security;
alter table voca_private.editions enable row level security;
alter table voca_private.course enable row level security;
alter table voca_private.ratings enable row level security;
revoke all on all tables in schema voca_private from public,anon,authenticated;

-- Private entry points run with a fixed search path and derive the account
-- exclusively from Supabase Auth. Only invoker wrappers are exposed in public.
create function voca_private.member() returns uuid language plpgsql stable
security invoker set search_path='' as $$
declare me uuid:=auth.uid();
begin
  if me is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)
    then raise insufficient_privilege using message='Sign in required'; end if;
  return me;
end $$;

create function voca_private.catalog(p_key text, p_dataset jsonb, download boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid:=voca_private.member();
  admin boolean:=exists(select from voca_private.admins where user_id=me);
  active_key text;
  result jsonb;
begin
  if not download and (p_key is not null or p_dataset is not null) then
    if not admin then raise insufficient_privilege using message='Administrator required'; end if;
    if p_dataset is null or p_key is null then raise sqlstate 'PT400' using message='Dataset required'; end if;
    insert into voca_private.editions(dataset_key,dataset) values(p_key,p_dataset)
      on conflict(dataset_key) do nothing;
    if not found and exists(select from voca_private.editions where dataset_key=p_key and dataset<>p_dataset)
      then raise sqlstate 'PT409' using message='Edition conflict'; end if;
    insert into voca_private.course values('grade9',p_key)
      on conflict(slug) do update set dataset_key=excluded.dataset_key;
  end if;
  select dataset_key into active_key from voca_private.course where slug='grade9';
  if download and (active_key is null or p_key is distinct from active_key)
    then raise sqlstate 'PT404' using message='Not published'; end if;
  select jsonb_build_object(
    'course','grade9','admin',admin,'active',b.dataset_key,'title',b.title,
    'secret',encode(sha256(b.seed||uuid_send(me)),'hex'),'revision',p.revision
  ) into result from (select active_key as k) x
    left join voca_private.editions b on b.dataset_key=x.k
    left join public.voca_study_profiles p on p.user_id=me and p.dataset_key=x.k;
  if download then
    result:=result||jsonb_build_object('dataset',(select dataset from voca_private.editions where dataset_key=active_key));
  end if;
  return result;
end $$;

create or replace function public.voca_catalog(p_key text default null,p_dataset jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$
  select voca_private.catalog(p_key,p_dataset,false)
$$;
create function public.voca_course_book(p_key text) returns jsonb
language sql security invoker set search_path='' as $$
  select voca_private.catalog(p_key,null,true)
$$;

create function voca_private.changes(p_key text,p_since uuid,p_after bigint,p_target uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  me uuid:=voca_private.member();
  rec public.voca_study_profiles%rowtype;
  replace_log boolean;
  start_pos bigint;
  end_pos bigint;
  packed jsonb;
begin
  if not exists(select from voca_private.course where slug='grade9' and dataset_key=p_key)
    then raise sqlstate 'PT409' using message='Course changed'; end if;
  select * into rec from public.voca_study_profiles where user_id=me and dataset_key=p_key;
  if not found then return null; end if;
  if p_target is not null and p_target<>rec.revision then return '{"restart":true}'; end if;
  if p_target is null and p_since=rec.revision then return '{"unchanged":true}'; end if;
  replace_log:=p_after is null or p_after <= rec.base or p_after>rec.tip;
  start_pos:=case when replace_log then rec.base else p_after end;
  end_pos:=least(start_pos+500,rec.tip);
  select coalesce(jsonb_agg(jsonb_build_array(replace(s.session_id::text,'-',''),
    s.words[i],s.grades[i],s.times_ms[i]) order by s.positions[i]),'[]'::jsonb) into packed
  from voca_private.ratings s cross join lateral generate_subscripts(s.positions,1) i
  where s.track=rec.track and s.positions[1]<=end_pos
    and s.positions[cardinality(s.positions)]>start_pos
    and s.positions[i]>start_pos and s.positions[i]<=end_pos;
  return jsonb_build_object('revision',rec.revision,'profile',case when p_target is null then rec.profile end,
    'cursor',(case when rec.tip=rec.base then 0 else end_pos end)::text,'replace',replace_log,
    'more',end_pos<rec.tip,'packed',packed);
end $$;
create or replace function public.voca_changes(p_key text,p_since uuid,p_after bigint,p_target uuid default null)
returns jsonb language sql stable security invoker set search_path='' as $$
  select voca_private.changes(p_key,p_since,p_after,p_target)
$$;

create function voca_private.commit_study(p_key text,p_expected uuid,p_profile jsonb,p_events jsonb,p_replace boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid:=voca_private.member();
  rec public.voca_study_profiles%rowtype;
  n int:=jsonb_array_length(p_events);
  stored int;
begin
  perform 1 from voca_private.course where slug='grade9' and dataset_key=p_key for share;
  if not found then raise sqlstate 'PT409' using message='Course changed'; end if;
  if p_replace is null or n is null or (not p_replace and n>1) or n>100000
    or octet_length(p_profile::text)>400000
    then raise sqlstate 'PT400' using message='Invalid study data'; end if;
  if p_expected is null then
    insert into public.voca_study_profiles(user_id,dataset_key,profile,tip)
      values(me,p_key,p_profile,n) on conflict do nothing returning * into rec;
  else
    update public.voca_study_profiles set profile=p_profile,revision=gen_random_uuid(),updated_at=now(),
      base=case when p_replace then tip else base end, tip=tip+n
      where user_id=me and dataset_key=p_key and revision=p_expected returning * into rec;
  end if;
  if not found then raise sqlstate 'PT409' using message='Version conflict'; end if;
  if p_replace then
    delete from voca_private.ratings where track=rec.track;
  end if;
  if n>0 then
    -- [session hex, word number, rating code, unix milliseconds].
    -- Grouping also makes large backup restores a single bulk insert.
    with items as (
      select (e->>0)::uuid as sid, (e->>1)::smallint as word, (e->>2)::smallint as grade,
        (e->>3)::bigint as ms, rec.tip-n+ord as pos
      from jsonb_array_elements(p_events) with ordinality as t(e,ord)
      where jsonb_array_length(e)=4 and e->>0 ~ '^[0-9a-f]{32}$'
    ), groups as (
      select sid,array_agg(word order by pos) words,array_agg(grade order by pos) grades,
        array_agg(ms order by pos) times,array_agg(pos order by pos) positions,
        (to_timestamp(min(ms)/1000.0) at time zone 'Asia/Seoul')::date study_day
      from items where word between 1 and 3000 and grade between 0 and 2
        and ms between -62135596800000 and 253402268399999
      group by sid having count(distinct word)=count(*)
        and (to_timestamp(min(ms)/1000.0) at time zone 'Asia/Seoul')::date =
            (to_timestamp(max(ms)/1000.0) at time zone 'Asia/Seoul')::date
    ), changed as (
      insert into voca_private.ratings as r(track,session_id,study_day,positions,words,grades,times_ms)
      select rec.track,sid,study_day,positions,words,grades,times from groups
      on conflict(track,session_id) do update set
        positions=r.positions||excluded.positions,words=r.words||excluded.words,
        grades=r.grades||excluded.grades,times_ms=r.times_ms||excluded.times_ms
      where r.study_day=excluded.study_day and not (r.words && excluded.words)
      returning session_id
    ) select coalesce(sum(cardinality(g.words)),0) into stored
      from groups g join changed c on g.sid=c.session_id;
    if stored<>n then raise sqlstate 'PT409' using message='Invalid or duplicate rating'; end if;
  end if;
  return jsonb_build_object('revision',rec.revision,'cursor',
    (case when rec.tip=rec.base then 0 else rec.tip end)::text);
end $$;

create or replace function public.commit_voca_study(
  p_key text,p_expected uuid,p_profile jsonb,p_events jsonb,p_replace boolean
) returns jsonb language sql security invoker set search_path='' as $$
  select voca_private.commit_study(p_key,p_expected,p_profile,p_events,p_replace)
$$;
revoke all on all functions in schema voca_private from public,anon,authenticated;
grant execute on function voca_private.catalog(text,jsonb,boolean),voca_private.changes(text,uuid,bigint,uuid),
  voca_private.commit_study(text,uuid,jsonb,jsonb,boolean) to authenticated;
revoke all on function public.voca_course_book(text) from public,anon,authenticated;
grant execute on function public.voca_course_book(text) to authenticated;
notify pgrst, 'reload schema';
