-- Run after the vector migration. Only synthetic rows, always rolled back.
begin;
do $test$
declare
  query_vector text:='[1'||repeat(',0',383)||']';
  ids text[]:=array['test:01','test:02','test:03'];
  invalid_vector text;
  hit record;
  n integer:=0;
begin
  if has_table_privilege('anon','voca_private.exam_vectors','select,insert,update,delete')
    or has_table_privilege('authenticated','voca_private.exam_vectors','select,insert,update,delete')
    or has_function_privilege('anon','public.match_voca_exam(text,text,text[])','execute')
    then raise exception 'unexpected vector grants'; end if;

  insert into voca_private.exam_vectors(chunk_id,parent_id,model,content_hash,embedding) values
    ('test:01','test:a','test',repeat('a',64),('[3,4'||repeat(',0',382)||']')::extensions.vector),
    ('test:02','test:b','test',repeat('b',64),query_vector::extensions.vector),
    ('test:03','test:c','other',repeat('c',64),query_vector::extensions.vector),
    ('test:04','test:d','test',repeat('d',64),query_vector::extensions.vector);

  set local role anon;
  begin
    perform public.match_voca_exam(query_vector,'test',ids);
    raise exception 'anon search allowed';
  exception when insufficient_privilege then null;
  end;
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  perform set_config('request.jwt.claims','{"is_anonymous":true}',true);
  begin
    perform public.match_voca_exam(query_vector,'test',ids);
    raise exception 'anonymous sign-in allowed';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims','{"is_anonymous":false}',true);

  for hit in select * from public.match_voca_exam(query_vector,'test',ids) loop
    n:=n+1;
    if hit.chunk_id is distinct from ids[3-n]
      or hit.parent_id is distinct from (array['test:b','test:a'])[n]
      or hit.content_hash is distinct from repeat((array['b','a'])[n],64)
      or hit.similarity is null or abs(hit.similarity-(array[1.0,0.6])[n])>0.00001
      then raise exception 'unexpected cosine match at position %',n; end if;
  end loop;
  if n<>2 then raise exception 'model or id filter failed'; end if;

  foreach invalid_vector in array array['[1,0]','[0'||repeat(',0',383)||']'] loop
    begin
      perform public.match_voca_exam(invalid_vector,'test',ids);
      raise exception 'invalid query vector accepted';
    exception when sqlstate 'PT400' or data_exception then null;
    end;
  end loop;
  begin
    perform public.match_voca_exam(query_vector,'test',array_fill(ids[1],array[81]));
    raise exception 'over 80 ids accepted';
  exception when sqlstate 'PT400' or data_exception then null;
  end;
  reset role;
end $test$;
rollback;
