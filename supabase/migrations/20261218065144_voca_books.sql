-- Immutable, private books. Changing the selection must never replace a study profile.
create table public.voca_books (
  user_id uuid not null references auth.users(id) on delete cascade,
  dataset_key text not null check (dataset_key ~ '^[a-f0-9]{64}$'),
  dataset jsonb not null check (
    jsonb_typeof(dataset) = 'object'
    and dataset ?& array['schemaVersion','datasetId','sourceSha256','words','title']
    and dataset->'schemaVersion' = '1'::jsonb
    and dataset->>'datasetId' <> 'sample'
    and dataset->>'sourceSha256' ~ '^[a-f0-9]{64}$'
    and jsonb_typeof(dataset->'words') = 'array'
    and jsonb_array_length(dataset->'words') = 3000
    and octet_length(dataset::text) <= 4500000
  ),
  title text generated always as (dataset->>'title') stored not null check(length(title) between 1 and 300),
  created_at timestamptz not null default now(),
  primary key (user_id, dataset_key)
);

create table public.voca_active_books (
  user_id uuid primary key,
  dataset_key text not null,
  foreign key (user_id,dataset_key) references public.voca_books on delete cascade
);

-- Preserve any pre-upgrade progress until the corresponding book is imported.
alter table public.voca_study_profiles add constraint voca_profile_book
  foreign key (user_id,dataset_key) references public.voca_books on delete cascade not valid;
do $$
begin
  if not exists(select from public.voca_study_profiles) then
    alter table public.voca_study_profiles validate constraint voca_profile_book;
  end if;
end $$;

alter table public.voca_books enable row level security;
alter table public.voca_active_books enable row level security;
revoke all on public.voca_books, public.voca_active_books from public,anon,authenticated;
grant select,insert on public.voca_books to authenticated;
grant select,insert,update on public.voca_active_books to authenticated;
create policy own_books on public.voca_books for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_selection on public.voca_active_books for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Only fetch the contents of the selected book, and skip those on a cache hit.
create function public.read_voca_books(p_known text default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'active', a.dataset_key,
    'dataset', case when a.dataset_key is distinct from p_known then b.dataset end,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('key', x.dataset_key, 'title', x.title)
                       order by x.created_at desc, x.dataset_key)
      from public.voca_books x where x.user_id = me.id
    ), '[]'::jsonb)
  )
  from (select auth.uid() as id) me
  left join public.voca_active_books a on a.user_id = me.id
  left join public.voca_books b on b.user_id = me.id and b.dataset_key = a.dataset_key
$$;

-- One transaction registers a validated book (optional) and selects it for the next login.
create function public.open_voca_book(p_key text, p_dataset jsonb default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null then raise sqlstate '42501' using message='Authentication required'; end if;
  if p_dataset is not null then
    insert into public.voca_books(user_id,dataset_key,dataset)
    values (owner_id,p_key,p_dataset) on conflict (user_id,dataset_key) do nothing;
    if not found and exists (
      select from public.voca_books where user_id=owner_id and dataset_key=p_key and dataset <> p_dataset
    ) then
      raise sqlstate 'PT409' using message='Book content differs';
    end if;
  elsif not exists (select from public.voca_books where user_id=owner_id and dataset_key=p_key) then
    raise sqlstate 'PT404' using message='Book not found';
  end if;
  insert into public.voca_active_books(user_id,dataset_key) values(owner_id,p_key)
    on conflict (user_id) do update set dataset_key=excluded.dataset_key;
  return public.read_voca_books(case when p_dataset is not null then p_key end);
end $$;
revoke all on function public.read_voca_books(text) from public,anon,authenticated;
revoke all on function public.open_voca_book(text,jsonb) from public,anon,authenticated;
grant execute on function public.read_voca_books(text) to authenticated;
grant execute on function public.open_voca_book(text,jsonb) to authenticated;
