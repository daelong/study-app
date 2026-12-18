-- Run against a migrated project with SQL Editor privileges. Nothing is committed.
begin;
do $test$
declare
  alice uuid:=gen_random_uuid();
  bob uuid:=gen_random_uuid();
  book text:=repeat('e',64);
  profile jsonb:='{"settings":{},"bookmarks":[],"sessions":{},"active":null}';
  events jsonb:='[{"wordId":"0001","sessionId":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","rating":"good","studyDate":"2026-12-18","reviewedAt":"2026-12-17T16:00:00.000Z"}]';
  rev uuid;
begin
  if has_function_privilege('anon','public.read_voca_study(text,uuid)','execute')
     or has_table_privilege('anon','public.voca_review_events','select') then
     raise exception 'unexpected guest access';
  end if;
  insert into auth.users(id) values(alice),(bob);
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',alice::text,true);
  rev:=public.save_voca_study(book,null,profile,events,false);
  if public.read_voca_study(book)#>>'{events,0,wordId}' is distinct from '0001' then raise exception 'round trip'; end if;
  if public.read_voca_study(book,rev)->>'unchanged' is distinct from 'true' then raise exception 'version'; end if;
  begin
    perform public.save_voca_study(book,gen_random_uuid(),profile,'[]',true);
    raise exception 'stale update succeeded';
  exception when sqlstate 'PT409' then null; end;
  begin
    perform public.save_voca_study(book,rev,profile,events,false);
    raise exception 'duplicate rating';
  exception when unique_violation then null; end;
  perform set_config('request.jwt.claim.sub',bob::text,true);
  if public.read_voca_study(book) is not null or exists(select from public.voca_review_events where user_id=alice) then
    raise exception 'leaked rows';
  end if;
  begin
    insert into public.voca_study_profiles(user_id,dataset_key,profile) values(alice,repeat('a',64),profile);
    raise exception 'cross-user write';
  exception when insufficient_privilege then null; end;
  perform public.save_voca_study(book,null,profile,'[]',false);
  perform set_config('request.jwt.claim.sub',alice::text,true);
  perform public.save_voca_study(book,rev,profile,'[]',true);
  if public.read_voca_study(book)->'events' is distinct from '[]'::jsonb then raise exception 'reset'; end if;
end $test$;
select 'owner, isolation, version, duplicate, reset passed' as tests;
rollback;
