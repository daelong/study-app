-- Run after migrations in the SQL editor. Only synthetic rows, always rolled back.
begin;
do $test$
declare
  a uuid:=gen_random_uuid();
  b uuid:=gen_random_uuid();
  c uuid:=gen_random_uuid();
  k text:=encode(extensions.gen_random_bytes(32),'hex');
  k2 text:=encode(extensions.gen_random_bytes(32),'hex');
  profile jsonb:='{"settings":{},"bookmarks":[],"sessions":{},"active":null}';
  first_event jsonb:='[["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",1,2,1797552000123]]';
  other_event jsonb:='[["bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",2,1,1797552011123]]';
  last_event jsonb:='[["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",3,0,1797552013123]]';
  batch jsonb;
  graded jsonb;
  word_profile jsonb;
  change jsonb;
  rating jsonb:='{"kind":"rating","event":["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",1,2,1797552000123],
    "cursor":1,"discard":[]}';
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
    or has_function_privilege('authenticated','public.voca_course_book(text)','execute')
    or has_function_privilege('anon','public.voca_catalog(text,jsonb)','execute')
    or has_function_privilege('anon','public.voca_changes(text,uuid,bigint,uuid)','execute')
    or has_function_privilege('anon','public.commit_voca_study(text,uuid,jsonb,jsonb,boolean)','execute')
    or has_function_privilege('anon','public.commit_voca_practice(text,uuid,text,integer,integer,boolean,boolean)','execute')
    or has_function_privilege('anon','voca_private.commit_practice(text,uuid,text,integer,integer,boolean,boolean)','execute')
    or has_function_privilege('anon','public.commit_voca_reading_pair(text,uuid,integer,integer,boolean,integer,boolean,boolean)','execute')
    or has_function_privilege('anon','public.commit_voca_word(text,uuid,jsonb)','execute')
    or has_function_privilege('anon','voca_private.commit_word(text,uuid,jsonb)','execute')
    or has_function_privilege('anon','public.commit_voca_settings(text,uuid,jsonb)','execute')
    or has_function_privilege('anon','voca_private.commit_settings(text,uuid,jsonb)','execute')
    then raise exception 'unexpected grants'; end if;
  insert into auth.users(id) values(a),(b),(c);
  insert into voca_private.admins values(a);
  update voca_private.course set dataset_key=k where slug='grade9';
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
  v:=public.voca_catalog();
  token:=v->>'secret';
  if length(token) is distinct from 64 or v->>'admin' is distinct from 'true' or v ? 'dataset'
    or v->>'active' is distinct from k then raise exception 'course metadata'; end if;
  begin
    perform public.voca_catalog(k,'{}'::jsonb);
    raise exception 'admin upload'; exception when insufficient_privilege then null;
  end;
  begin
    perform voca_private.catalog(k,null,true);
    raise exception 'private download'; exception when insufficient_privilege then null;
  end;
  v:=public.commit_voca_study(k,null,profile,first_event,false);
  rev:=(v->>'revision')::uuid;
  if v->>'cursor' is distinct from '1' or public.voca_catalog()->>'revision' is distinct from rev::text then raise exception 'commit'; end if;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if public.voca_catalog()->>'admin' is distinct from 'false' or public.voca_catalog()->>'secret'=token
    or public.voca_catalog() ? 'dataset'
    or public.voca_changes(k,null,0) is not null then raise exception 'isolation'; end if;
  begin
    perform public.voca_catalog(k2,'{}'::jsonb);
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
  v:=public.commit_voca_study(k,rev,profile||'{"bookmarks":["0001"],"settings":{"theme":"dark",
    "grammarReviewIds":[751,3],"practiceNext":{"reading":7},
    "practiceAnswers":{"1":{"grammar":[1,0,2,3,1],"reading":[1,2]}}}}','[]',false);
  if public.voca_changes(k,rev,3)->'packed'<>'[]'::jsonb then raise exception 'profile delta'; end if;
  rev:=(v->>'revision')::uuid;
  v:=public.commit_voca_practice(k,rev,'grammar',6,2,false,false);
  if v->>'cursor' is distinct from '3' or v ? 'profile' or v->>'revision' is not distinct from rev::text
    then raise exception 'practice commit'; end if;
  begin
    perform public.commit_voca_practice(k,rev,'grammar',6,1,true,false);
    raise exception 'stale practice'; exception when sqlstate 'PT409' then null;
  end;
  rev:=(v->>'revision')::uuid;
  graded:=public.voca_changes(k,null,3)->'profile';
  if graded#>'{settings,practiceAnswers,1,grammar}' is distinct from
      '[1,0,2,3,1,2,null,null,null,null,null,null,null,null,null,null,null,null,null,null]'::jsonb
    or graded#>'{settings,practiceAnswers,1,reading}' is distinct from '[1,2]'::jsonb
    or graded#>'{settings,practiceNext}' is distinct from '{"grammar":7,"reading":7}'::jsonb
    or graded#>'{settings,grammarReviewIds}' is distinct from '[3,751]'::jsonb
    or graded#>>'{settings,theme}' is distinct from 'dark' or graded->'bookmarks' is distinct from '["0001"]'::jsonb
    then raise exception 'practice preservation'; end if;
  v:=public.commit_voca_practice(k,rev,'grammar',6,1,true,true);
  rev:=(v->>'revision')::uuid;
  if public.voca_changes(k,null,0)->'profile' is distinct from jsonb_set(graded,'{settings,grammarReviewIds}','[3]')
    or public.voca_changes(k,null,0)->'packed' is distinct from first_event||other_event||last_event
    then raise exception 'review changed original grade or word history'; end if;
  begin
    perform public.commit_voca_reading_pair(k,rev,7,2,true,3,false,false);
    raise exception 'not a pair start'; exception when sqlstate 'PT400' then null;
  end;
  begin
    perform public.commit_voca_reading_pair(k,rev,6,2,true,4,false,false);
    raise exception 'invalid second pick'; exception when sqlstate 'PT400' then null;
  end;
  if public.voca_changes(k,rev,3)->>'unchanged' is distinct from 'true'
    then raise exception 'partial reading pair'; end if;
  v:=public.commit_voca_reading_pair(k,rev,6,2,true,0,false,false);
  if v ? 'profile' or v->>'cursor' is distinct from '3'
    then raise exception 'reading pair response'; end if;
  begin
    perform public.commit_voca_reading_pair(k,rev,6,1,true,3,true,false);
    raise exception 'stale reading pair'; exception when sqlstate 'PT409' then null;
  end;
  rev:=(v->>'revision')::uuid;
  graded:=public.voca_changes(k,null,0)->'profile';
  if graded#>'{settings,practiceAnswers,1,reading}' is distinct from
      '[1,2,null,null,null,2,0,null,null,null,null,null,null,null,null,null,null,null,null,null]'::jsonb
    or graded#>'{settings,practiceNext}' is distinct from '{"grammar":7,"reading":8}'::jsonb
    or graded#>'{settings,readingReviewIds}' is distinct from '[305]'::jsonb
    then raise exception 'reading pair grades'; end if;
  v:=public.commit_voca_reading_pair(k,rev,6,2,true,3,true,true);
  rev:=(v->>'revision')::uuid;
  if public.voca_changes(k,null,0)->'profile' is distinct from jsonb_set(graded,'{settings,readingReviewIds}','[]')
    then raise exception 'reading pair review changed original grades'; end if;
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
  reset role;
  update voca_private.course set dataset_key=k2 where slug='grade9';
  set local role authenticated;
  v:=public.commit_voca_practice(k2,null,'reading',3000,0,false,false);
  rev:=(v->>'revision')::uuid;
  graded:=public.voca_changes(k2,null,0)->'profile';
  if v->>'cursor' is distinct from '0' or graded#>>'{settings,theme}' is distinct from 'system'
    or graded#>'{settings,practiceAnswers,150,reading,19}' is distinct from '0'::jsonb
    or graded#>'{settings,practiceNext}' is distinct from '{"reading":1}'::jsonb
    or graded#>'{settings,readingReviewIds}' is distinct from '[3000]'::jsonb
    then raise exception 'first practice'; end if;
  begin
    perform public.commit_voca_practice(k2,null,'reading',1,1,true,false);
    raise exception 'duplicate first practice'; exception when sqlstate 'PT409' then null;
  end;
  begin
    perform public.commit_voca_practice(k2,rev,'reading',3001,1,false,false);
    raise exception 'invalid question'; exception when sqlstate 'PT400' then null;
  end;
  begin
    perform public.commit_voca_practice(k2,rev,'grammar',1,4,false,false);
    raise exception 'invalid pick'; exception when sqlstate 'PT400' then null;
  end;
  begin
    perform public.commit_voca_practice(k2,rev,'other',1,1,false,false);
    raise exception 'invalid subject'; exception when sqlstate 'PT400' then null;
  end;
  perform set_config('request.jwt.claim.sub',b::text,true);
  begin
    perform public.commit_voca_practice(k2,rev,'reading',1,1,true,false);
    raise exception 'different learner'; exception when sqlstate 'PT409' then null;
  end;
  begin
    perform public.commit_voca_word(k2,rev,'{"kind":"bookmark","wordId":"0001","marked":true}');
    raise exception 'foreign word revision'; exception when sqlstate 'PT409' then null;
  end;
  v:=public.commit_voca_word(k2,null,'{"kind":"bookmark","wordId":"0001","marked":true}');
  if public.voca_changes(k2,null,0)#>>'{profile,settings,theme}' is distinct from 'system'
    then raise exception 'first bookmark'; end if;
  perform set_config('request.jwt.claim.sub',a::text,true);
  if public.voca_changes(k2,null,0)->'profile' is distinct from graded then raise exception 'practice isolation'; end if;
  begin
    perform public.commit_voca_word(k2,rev,'{"kind":"start","mode":"day","studyDate":"2026-12-18",
      "sessionId":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","queue":["0001","0001"]}');
    raise exception 'duplicate queue'; exception when sqlstate 'PT400' then null;
  end;
  v:=public.commit_voca_word(k2,rev,'{"kind":"start","mode":"day","studyDate":"2026-12-18",
    "sessionId":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","queue":["0001","0003"]}');
  if v ? 'profile' or v->>'cursor' is distinct from '0' then raise exception 'start response'; end if;
  begin
    perform public.commit_voca_word(k2,rev,rating);
    raise exception 'stale rating'; exception when sqlstate 'PT409' then null;
  end;
  rev:=(v->>'revision')::uuid;
  begin
    perform public.commit_voca_word(k2,rev,rating||'{"profile":{}}');
    raise exception 'unexpected profile'; exception when sqlstate 'PT400' then null;
  end;
  begin
    perform public.commit_voca_word(k2,rev,jsonb_set(rating,'{event,1}','2'));
    raise exception 'word outside queue'; exception when sqlstate 'PT400' then null;
  end;
  begin
    perform public.commit_voca_word(k2,rev,jsonb_set(rating,'{event,3}','0'));
    raise exception 'wrong study date'; exception when sqlstate 'PT400' then null;
  end;
  v:=public.commit_voca_word(k2,rev,'{"kind":"start","mode":"hard","studyDate":"2026-12-18",
    "sessionId":"cccccccccccccccccccccccccccccccc","queue":["0003"]}');
  rev:=(v->>'revision')::uuid;
  begin
    perform public.commit_voca_word(k2,rev,rating||'{"discard":["hard"]}');
    raise exception 'inactive discard'; exception when sqlstate 'PT400' then null;
  end;
  v:=public.commit_voca_word(k2,rev,rating);
  rev:=(v->>'revision')::uuid;
  word_profile:=public.voca_changes(k2,null,0)->'profile';
  if word_profile->>'active' is distinct from 'hard' or word_profile#>>'{sessions,day,cursor}' is distinct from '1'
    or word_profile#>'{sessions,day,ratedIds}' is distinct from '["0001"]'::jsonb
    then raise exception 'inactive rating'; end if;
  begin
    perform public.commit_voca_word(k2,rev,rating);
    raise exception 'duplicate word rating'; exception when sqlstate 'PT409' then null;
  end;
  v:=public.commit_voca_word(k2,rev,'{"kind":"resume","mode":"day","sessionId":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}');
  v:=public.commit_voca_word(k2,(v->>'revision')::uuid,'{"kind":"bookmark","wordId":"0003","marked":true}');
  v:=public.commit_voca_word(k2,(v->>'revision')::uuid,
    rating||jsonb_build_object('event',last_event->0,'discard','["hard"]'::jsonb));
  word_profile:=public.voca_changes(k2,null,0)->'profile';
  if word_profile->>'active' is distinct from 'day' or word_profile->'sessions' ? 'hard'
    or word_profile->'bookmarks' is distinct from '["0003"]'::jsonb
    or word_profile->'settings' is distinct from graded->'settings'
    or word_profile#>'{sessions,day,ratedIds}' is distinct from '["0001","0003"]'::jsonb
    then raise exception 'word patch preservation'; end if;
  v:=public.commit_voca_word(k2,(v->>'revision')::uuid,
    rating||jsonb_build_object('event',other_event->0,'cursor',null));
  if v->>'cursor' is distinct from '3' or public.voca_changes(k2,null,0)->'profile' is distinct from word_profile
    or public.voca_changes(k2,null,0)->'packed' is distinct from first_event||last_event||other_event
    then raise exception 'orphan rating'; end if;
  v:=public.commit_voca_word(k2,(v->>'revision')::uuid,'{"kind":"bookmark","wordId":"0003","marked":false}');
  rev:=(v->>'revision')::uuid;
  if public.voca_changes(k2,null,0)#>'{profile,bookmarks}' is distinct from '[]'::jsonb
    then raise exception 'bookmark removal'; end if;
  perform set_config('request.jwt.claim.sub',c::text,true);
  begin
    perform public.commit_voca_settings(k2,rev,'{"kind":"reset"}');
    raise exception 'foreign reset'; exception when sqlstate 'PT409' then null;
  end;
  v:=public.commit_voca_settings(k2,null,'{"kind":"settings","changes":{"theme":"light"}}');
  if public.voca_changes(k2,null,0)#>'{profile,settings}' is distinct from
    '{"theme":"light","goal":20,"startDay":null,"speed":1}'::jsonb then raise exception 'first settings'; end if;
  perform set_config('request.jwt.claim.sub',a::text,true);
  v:=public.commit_voca_word(k2,rev,'{"kind":"start","mode":"new","studyDate":"2026-12-18",
    "sessionId":"dddddddddddddddddddddddddddddddd","queue":["0002"]}');
  v:=public.commit_voca_settings(k2,(v->>'revision')::uuid,'{"kind":"settings","changes":{"speed":1.2,"theme":"dark"}}');
  if v ? 'profile' or v->>'cursor' is distinct from '3'
    or public.voca_changes(k2,null,0)#>>'{profile,active}' is distinct from 'new'
    then raise exception 'settings response or active session'; end if;
  begin
    perform public.commit_voca_settings(k2,rev,'{"kind":"reset"}');
    raise exception 'stale reset'; exception when sqlstate 'PT409' then null;
  end;
  v:=public.commit_voca_settings(k2,(v->>'revision')::uuid,'{"kind":"settings","changes":{"goal":30,"startDay":150}}');
  rev:=(v->>'revision')::uuid;
  word_profile:=public.voca_changes(k2,null,0)->'profile';
  if word_profile->'active' is distinct from 'null'::jsonb or word_profile->'sessions' ? 'new'
    or word_profile#>>'{sessions,day,cursor}' is distinct from '1'
    or word_profile->'settings' is distinct from (graded->'settings')||'{"speed":1.2,"theme":"dark","goal":30,"startDay":150}'
    then raise exception 'new session or settings preservation'; end if;
  v:=public.commit_voca_settings(k2,rev,'{"kind":"note","original":null,"changes":
    {"word":"Take off","meaningKo":"이륙하다","exampleEn":"We take off.","translationKo":""}}');
  v:=public.commit_voca_settings(k2,(v->>'revision')::uuid,'{"kind":"note","original":null,"changes":
    {"word":"test","meaningKo":"","exampleEn":"","translationKo":""}}');
  v:=public.commit_voca_settings(k2,(v->>'revision')::uuid,
    '{"kind":"note","original":"Take off","changes":{"rating":"hard"}}');
  if public.voca_changes(k2,null,0)#>>'{profile,settings,wordNotes,1,rating}' is distinct from 'hard'
    then raise exception 'rating must preserve note order'; end if;
  v:=public.commit_voca_settings(k2,(v->>'revision')::uuid,
    '{"kind":"note","original":"Take off","changes":{"rating":"unrated"}}');
  v:=public.commit_voca_settings(k2,(v->>'revision')::uuid,
    '{"kind":"note","original":"Take off","changes":{"rating":"good"}}');
  v:=public.commit_voca_settings(k2,(v->>'revision')::uuid,
    '{"kind":"note","original":"Take off","changes":{"word":"take off","translationKo":"우리는 이륙한다."}}');
  rev:=(v->>'revision')::uuid;
  if public.voca_changes(k2,null,0)#>'{profile,settings,wordNotes,0}' is distinct from
    '{"word":"take off","meaningKo":"이륙하다","exampleEn":"We take off.","translationKo":"우리는 이륙한다.","rating":"good"}'::jsonb
    then raise exception 'partial note update'; end if;
  for change in select value from jsonb_array_elements('[
    {"kind":"reset","profile":{}},
    {"kind":"settings","changes":{"practiceAnswers":{}}},
    {"kind":"settings","changes":{"goal":"30"}},
    {"kind":"settings","changes":{"startDay":151}},
    {"kind":"settings","changes":{"speed":2}},
    {"kind":"settings","changes":{"theme":null}},
    {"kind":"note","original":null,"changes":{"word":"incomplete"}},
    {"kind":"note","original":"test","changes":{}},
    {"kind":"note","original":"test","changes":{"rating":"again"}},
    {"kind":"note","original":"test","changes":{"rating":null}},
    {"kind":"note","original":"test","changes":{"word":"TAKE  OFF"}},
    {"kind":"note","original":"test","changes":{"translationKo":"예문 없음"}},
    {"kind":"note","original":"test","changes":{"profile":{}}}
  ]') loop
    begin
      perform public.commit_voca_settings(k2,rev,change);
      raise exception 'invalid change accepted %',change; exception when sqlstate 'PT400' then null;
    end;
  end loop;
  begin
    perform public.commit_voca_settings(k2,rev,'{"kind":"note","original":"missing","changes":null}');
    raise exception 'missing note'; exception when sqlstate 'PT409' then null;
  end;
  v:=public.commit_voca_settings(k2,rev,'{"kind":"note","original":"test","changes":null}');
  v:=public.commit_voca_word(k2,(v->>'revision')::uuid,'{"kind":"bookmark","wordId":"0003","marked":true}');
  rev:=(v->>'revision')::uuid;
  if public.voca_changes(k2,null,0)->'packed' is distinct from first_event||last_event||other_event
    then raise exception 'settings lost history'; end if;
  v:=public.commit_voca_settings(k2,rev,'{"kind":"reset"}');
  if v ? 'profile' or v->>'cursor' is distinct from '0' then raise exception 'reset response'; end if;
  v:=public.voca_changes(k2,rev,3);
  if v->>'replace' is distinct from 'true' or v->'packed' is distinct from '[]'::jsonb
    or v->'profile' is distinct from '{"active":null,"sessions":{},"bookmarks":[],"settings":{
      "goal":30,"speed":1.2,"startDay":150,"theme":"dark","practiceAnswers":{},"practiceNext":{},
      "grammarReviewIds":[],"readingReviewIds":[],"wordNotes":[
        {"word":"take off","meaningKo":"이륙하다","exampleEn":"We take off.","translationKo":"우리는 이륙한다.","rating":"good"}]}}'::jsonb
    then raise exception 'reset preservation'; end if;
  rev:=(v->>'revision')::uuid;
  begin
    perform public.voca_course_book(k); raise exception 'book download'; exception when insufficient_privilege then null;
  end;
  begin
    perform public.commit_voca_study(k,null,profile,'[]',false); raise exception 'stale edition'; exception when sqlstate 'PT409' then null;
  end;
  reset role;
  update voca_private.course set dataset_key=k where slug='grade9';
  set local role authenticated;
  begin
    perform public.commit_voca_practice(k2,rev,'reading',1,1,true,false);
    raise exception 'inactive edition'; exception when sqlstate 'PT409' then null;
  end;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if public.voca_changes(k,null,0)->'packed' is distinct from other_event then raise exception 'lost history'; end if;
  reset role;
end $test$;
rollback;
