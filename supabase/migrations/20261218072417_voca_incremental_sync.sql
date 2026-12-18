-- The client caches only ciphertext. A fresh authorized catalog is required
-- before reading a book, even if the browser has a copy of its contents.
alter table public.voca_books add column cache_secret text not null
  default encode(extensions.gen_random_bytes(32), 'hex')
  check (cache_secret ~ '^[0-9a-f]{64}$');

-- Normal imports are immutable. Invalidate any device cache on admin corrections too.
create function public.rotate_voca_cache() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.cache_secret := encode(extensions.gen_random_bytes(32), 'hex');
  return new;
end $$;
revoke all on function public.rotate_voca_cache() from public, anon, authenticated;
create trigger rotate_voca_cache before update of dataset on public.voca_books
  for each row execute function public.rotate_voca_cache();

create function public.voca_catalog(p_key text default null, p_dataset jsonb default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise sqlstate '42501' using message='Authentication required'; end if;
  if p_dataset is not null then
    -- The existing importer checks collisions and selects atomically. On upload
    -- its response already skips the book body.
    perform public.open_voca_book(p_key, p_dataset);
  elsif p_key is not null then
    if not exists (select from public.voca_books where user_id=me and dataset_key=p_key) then
      raise sqlstate 'PT404' using message='Book not found';
    end if;
    insert into public.voca_active_books(user_id,dataset_key) values(me,p_key)
      on conflict (user_id) do update set dataset_key=excluded.dataset_key;
  end if;
  return (
    select jsonb_build_object(
      'active', b.dataset_key, 'secret', b.cache_secret, 'revision', p.revision,
      'items', coalesce((
        select jsonb_agg(jsonb_build_object('key', x.dataset_key, 'title', x.title)
                         order by x.created_at desc, x.dataset_key)
        from public.voca_books x where x.user_id = me
      ), '[]'::jsonb)
    )
    from (select me as id) u
    left join public.voca_active_books a on a.user_id = u.id
    left join public.voca_books b on b.user_id = u.id and b.dataset_key = a.dataset_key
    left join public.voca_study_profiles p on p.user_id = u.id and p.dataset_key = a.dataset_key
  );
end $$;

-- A cursor is an actual identity value in this owner's book, not a row count
-- or a timestamp. Replacements delete every old seq, including on legacy writes.
-- A missing cursor therefore means "discard old events". Never assume contiguous IDs.
create function public.voca_changes(
  p_key text, p_since uuid, p_after bigint, p_target uuid default null
) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  me uuid := auth.uid();
  rec public.voca_study_profiles%rowtype;
  start_seq bigint := coalesce(p_after, 0);
  reset_log boolean;
  result jsonb;
begin
  select * into rec from public.voca_study_profiles
    where user_id=me and dataset_key=p_key;
  if not found then return null; end if;
  if p_target is not null and p_target <> rec.revision then
    return jsonb_build_object('restart', true);
  end if;
  if p_since = rec.revision and p_target is null then
    return jsonb_build_object('unchanged', true);
  end if;
  reset_log := start_seq <= 0 or not exists (
    select from public.voca_review_events where user_id=me and dataset_key=p_key and seq=start_seq
  );
  if reset_log then start_seq := 0; end if;

  -- Bound cold starts and large restores. Only the first page includes the profile.
  with batch as materialized (
    select seq,session_id,word_id,rating,reviewed_at,study_date
    from public.voca_review_events
    where user_id=me and dataset_key=p_key and seq>start_seq
    order by seq limit 501
  ), page as (select * from batch order by seq limit 500)
  select jsonb_build_object(
    'revision', rec.revision,
    'profile', case when p_target is null then rec.profile end,
    'replace', reset_log,
    'cursor', coalesce(max(seq),start_seq)::text,
    'more', (select count(*) > 500 from batch),
    'events', coalesce(jsonb_agg(jsonb_build_object(
      'id',session_id || ':' || word_id,'sessionId',session_id,'wordId',word_id,
      'rating',rating,'studyDate',study_date,
      'reviewedAt',to_char(reviewed_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    ) order by seq),'[]'::jsonb)
  ) into result from page;
  return result;
end $$;

-- Return the high-water mark from the same transaction as the optimistic write.
create function public.commit_voca_study(
  p_key text, p_expected uuid, p_profile jsonb, p_events jsonb, p_replace boolean
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  rev uuid;
  last_seq bigint;
begin
  rev := public.save_voca_study(p_key,p_expected,p_profile,p_events,p_replace);
  select seq into last_seq from public.voca_review_events
    where user_id=(select auth.uid()) and dataset_key=p_key order by seq desc limit 1;
  return jsonb_build_object('revision',rev,'cursor',coalesce(last_seq,0)::text);
end $$;

revoke all on function public.voca_catalog(text,jsonb), public.voca_changes(text,uuid,bigint,uuid),
  public.commit_voca_study(text,uuid,jsonb,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.voca_catalog(text,jsonb), public.voca_changes(text,uuid,bigint,uuid),
  public.commit_voca_study(text,uuid,jsonb,jsonb,boolean) to authenticated;
