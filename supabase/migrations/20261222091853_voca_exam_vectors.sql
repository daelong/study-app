create extension if not exists vector with schema extensions;

-- Derived search data only. Source material and study records stay separate.
create table voca_private.exam_vectors (
  chunk_id text primary key,
  parent_id text not null,
  model text not null,
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  embedding extensions.vector(384) not null check (extensions.vector_norm(embedding)>0)
);
alter table voca_private.exam_vectors enable row level security;
revoke all on voca_private.exam_vectors from public, anon, authenticated;

create function voca_private.match_voca_exam(p_embedding text, p_model text, p_ids text[])
returns table(chunk_id text, parent_id text, content_hash text, similarity double precision)
language plpgsql stable security definer set search_path='' as $$
declare
  query_vector extensions.vector(384);
begin
  perform voca_private.member();
  if p_embedding is null or octet_length(p_embedding)>16384
    or coalesce(cardinality(p_ids),0) not between 1 and 80
    then raise sqlstate 'PT400' using message='Invalid exam search'; end if;
  query_vector:=p_embedding::extensions.vector(384);
  if extensions.vector_norm(query_vector)<=0
    then raise sqlstate 'PT400' using message='Empty exam vector'; end if;

  -- At most 80 questions. Exact cosine ranking after the type filter.
  return query
    select d.chunk_id,d.parent_id,d.content_hash,
      1 - (d.embedding operator(extensions.<=>) query_vector)
    from voca_private.exam_vectors d
    where d.model=p_model and d.chunk_id=any(p_ids)
    order by d.embedding operator(extensions.<=>) query_vector, d.chunk_id
    limit 12;
end $$;

create function public.match_voca_exam(p_embedding text, p_model text, p_ids text[])
returns table(chunk_id text, parent_id text, content_hash text, similarity double precision)
language sql stable security invoker set search_path='' as $$
  select * from voca_private.match_voca_exam(p_embedding,p_model,p_ids)
$$;

revoke all on function voca_private.match_voca_exam(text,text,text[]),
  public.match_voca_exam(text,text,text[]) from public, anon, authenticated;
grant execute on function voca_private.match_voca_exam(text,text,text[]),
  public.match_voca_exam(text,text,text[]) to authenticated;
notify pgrst, 'reload schema';
