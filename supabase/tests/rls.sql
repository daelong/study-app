-- Run after migrations in the SQL editor. Only synthetic rows, always rolled back.
begin;
do $test$
declare
  a uuid:=gen_random_uuid();
  b uuid:=gen_random_uuid();
  k text:=encode(extensions.gen_random_bytes(32),'hex');
  k2 text:=encode(extensions.gen_random_bytes(32),'hex');
  book jsonb:=jsonb_build_object('schemaVersion',1,'datasetId','test','title','Test',
    'sourceSha256',repeat('1',64),'words',(select jsonb_agg(i) from generate_series(1,3000) i));
  profile jsonb:='{"settings":{},"bookmarks":[],"sessions":{},"active":null}';
  first_event jsonb:='[["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",1,2,1797552000123]]';
  other_event jsonb:='[["bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",2,1,1797552011123]]';
  last_event jsonb:='[["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",3,0,1797552013123]]';
  batch jsonb;
  v jsonb;
  token text;
  rev uuid;
  cursor_before bigint;
begin
  if has_table_privilege('authenticated','public.voca_books','insert')
    or has_table_privilege('authenticated','voca_private.example_usage','update')
    or has_function_privilege('anon','public.reserve_voca_example()','execute')
    or has_table_privilege('authenticated','public.voca_study_profiles','update')
    or has_table_privilege('authenticated','voca_private.ratings','select')
    or has_table_privilege('authenticated','voca_private.admins','insert')
    or has_function_privilege('authenticated','public.open_voca_book(text,jsonb)','execute')
    or has_function_privilege('authenticated','public.save_voca_study(text,uuid,jsonb,jsonb,boolean)','execute')
    or has_function_privilege('anon','public.voca_course_book(text)','execute')
    or has_function_privilege('anon','public.voca_catalog(text,jsonb)','execute')
    or has_function_privilege('anon','public.voca_changes(text,uuid,bigint,uuid)','execute')
    or has_function_privilege('anon','public.commit_voca_study(text,uuid,jsonb,jsonb,boolean)','execute')
    then raise exception 'unexpected grants'; end if;
  insert into auth.users(id) values(a),(b);
  insert into voca_private.admins values(a);
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',a::text,true);
  for i in 1..50 loop
    if public.reserve_voca_example() is not true then raise exception 'quota too low'; end if;
  end loop;
  if public.reserve_voca_example() is not false then raise exception 'quota exceeded'; end if;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if public.reserve_voca_example() is not true then raise exception 'quota isolation'; end if;
  reset role;
  update voca_private.example_usage set study_day=study_day-1 where user_id=a;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',a::text,true);
  if public.reserve_voca_example() is not true then raise exception 'quota reset'; end if;
  v:=public.voca_catalog(k,book);
  token:=v->>'secret';
  if length(token) is distinct from 64 or v->>'admin' is distinct from 'true' or v ? 'dataset'
    or v->>'active' is distinct from k then raise exception 'publish'; end if;
  perform public.voca_catalog(k,book);
  begin
    perform public.voca_catalog(k,book||'{"title":"Oops"}');
    raise exception 'collision'; exception when sqlstate 'PT409' then null;
  end;
  v:=public.commit_voca_study(k,null,profile,first_event,false);
  rev:=(v->>'revision')::uuid;
  if v->>'cursor' is distinct from '1' or public.voca_catalog()->>'revision' is distinct from rev::text then raise exception 'commit'; end if;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if public.voca_catalog()->>'admin' is distinct from 'false' or public.voca_catalog()->>'secret'=token
    or public.voca_course_book(k)->'dataset' is distinct from book
    or public.voca_changes(k,null,0) is not null then raise exception 'isolation'; end if;
  begin
    perform public.voca_catalog(k2,book);
    raise exception 'unauthorized publish'; exception when insufficient_privilege then null;
  end;
  begin
    perform public.voca_catalog(k,null);
    raise exception 'unauthorized switch'; exception when insufficient_privilege then null;
  end;
  perform public.commit_voca_study(k,null,profile,other_event,false);
  perform set_config('request.jwt.claim.sub',a::text,true);
  if public.voca_changes(k,rev,1)->>'unchanged' is distinct from 'true' then raise exception 'warm'; end if;
  begin
    perform public.commit_voca_study(k,gen_random_uuid(),profile,other_event,false);
    raise exception 'stale'; exception when sqlstate 'PT409' then null;
  end;
  begin
    perform public.commit_voca_study(k,rev,profile,first_event,false);
    raise exception 'duplicate'; exception when sqlstate 'PT409' then null;
  end;
  v:=public.commit_voca_study(k,rev,profile,other_event,false);
  if public.voca_changes(k,rev,1)->'packed' is distinct from other_event then raise exception 'delta'; end if;
  rev:=(v->>'revision')::uuid;
  v:=public.commit_voca_study(k,rev,profile,last_event,false);
  if public.voca_changes(k,null,0)->'packed' is distinct from first_event||other_event||last_event
    then raise exception 'interleaved'; end if;
  rev:=(v->>'revision')::uuid;
  v:=public.commit_voca_study(k,rev,profile,'[]',false);
  if public.voca_changes(k,rev,3)->'packed'<>'[]'::jsonb then raise exception 'profile delta'; end if;
  rev:=(v->>'revision')::uuid;
  select jsonb_agg(jsonb_build_array(repeat('c',32),i,i%3,1797552013123+i) order by i)
    into batch from generate_series(1,501) i;
  v:=public.commit_voca_study(k,rev,profile,batch,true);
  rev:=(v->>'revision')::uuid;
  v:=public.voca_changes(k,null,3);
  cursor_before:=(v->>'cursor')::bigint;
  if v->>'replace' is distinct from 'true' or jsonb_array_length(v->'packed')<>500 or not (v->>'more')::boolean
    then raise exception 'replace'; end if;
  if public.voca_changes(k,null,cursor_before,rev)#>'{packed,0}' is distinct from batch->500 then raise exception 'page2'; end if;
  perform public.commit_voca_study(k,rev,profile,'[]',true);
  if public.voca_changes(k,null,cursor_before,rev)->>'restart' is distinct from 'true'
    or public.voca_changes(k,null,3)->>'cursor' is distinct from '0' then raise exception 'reset'; end if;
  perform public.voca_catalog(k2,book);
  begin
    perform public.voca_course_book(k); raise exception 'old edition'; exception when sqlstate 'PT404' then null;
  end;
  begin
    perform public.commit_voca_study(k,null,profile,'[]',false); raise exception 'stale edition'; exception when sqlstate 'PT409' then null;
  end;
  perform public.voca_catalog(k,book);
  perform set_config('request.jwt.claim.sub',b::text,true);
  if public.voca_changes(k,null,0)->'packed' is distinct from other_event then raise exception 'lost history'; end if;
  reset role;
end $test$;
rollback;
