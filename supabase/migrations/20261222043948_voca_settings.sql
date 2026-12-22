-- Settings, personal notes and resets use the same revision as word and practice actions.
create function voca_private.commit_settings(p_key text,p_expected uuid,p_change jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid:=voca_private.member();
  doc jsonb;
  settings jsonb;
  action text:=p_change->>'kind';
  delta jsonb:=p_change->'changes';
  fields text[]:=array['word','meaningKo','exampleEn','translationKo'];
  notes jsonb;
  note jsonb:='{}';
  idx int;
begin
  if p_expected is null then
    doc:='{"settings":{"goal":20,"speed":1,"startDay":null,"theme":"system"},"active":null,"sessions":{},"bookmarks":[]}';
  else
    select profile into doc from public.voca_study_profiles
      where user_id=me and dataset_key=p_key and revision=p_expected;
    if not found then raise sqlstate 'PT409' using message='Version conflict'; end if;
  end if;

  settings:=doc->'settings';
  if action='settings' then
    if p_change-array['kind','changes']<>'{}' or jsonb_typeof(delta) is distinct from 'object'
      then raise sqlstate 'PT400' using message='Invalid settings'; end if;
    if delta='{}' or delta-array['goal','startDay','speed','theme']<>'{}'
      or delta->'goal' not in ('10','20','30','40','60')
      or delta->'speed' not in ('0.8','1','1.2')
      or delta->'theme' not in ('"system"','"dark"','"light"')
      or (delta->'startDay'<>'null' and ((delta->'startDay')::text !~ '^[1-9][0-9]{0,2}$' or delta->'startDay'>'150'))
      then raise sqlstate 'PT400' using message='Invalid preference'; end if;
    if (delta ? 'goal' and delta->'goal' is distinct from settings->'goal')
      or (delta ? 'startDay' and delta->'startDay' is distinct from settings->'startDay') then
      doc:=doc#-'{sessions,new}';
      if doc->>'active'='new' then doc:=jsonb_set(doc,'{active}','null'); end if;
    end if;
    settings:=settings||delta;
  elsif action='note' then
    if (p_change-array['kind','original','changes']='{}'
      and jsonb_typeof(p_change->'original') in ('null','string')
      and jsonb_typeof(delta) in ('null','object')
      and delta<>'{}'
      and (p_change->'original'<>'null' or delta<>'null')) is not true
      then raise sqlstate 'PT400' using message='Invalid note change'; end if;
    notes:=coalesce(settings->'wordNotes','[]');
    if p_change->'original'<>'null' then
      select v,ord-1 into note,idx from jsonb_array_elements(notes) with ordinality as x(v,ord)
        where v->>'word'=p_change->>'original';
      if not found then raise sqlstate 'PT409' using message='Note changed'; end if;
      notes:=notes-idx;
    end if;
    if delta<>'null' then
      note:=note||delta;
      if note-fields<>'{}' or not (note ?& fields) or note->>'word' !~ '[a-zA-Z]'
        or (note->>'translationKo'<>'' and note->>'exampleEn'='')
        or exists(select from jsonb_each_text(note) as f(k,v)
          where jsonb_typeof(note->k)<>'string' or v ~ '^\s|\s$'
            -- Zod measures string lengths in UTF-16 code units.
            or length(v)+regexp_count(v,U&'[\+010000-\+10FFFF]') >
              case k when 'word' then 100 when 'meaningKo' then 200 else 400 end)
        then raise sqlstate 'PT400' using message='Invalid note'; end if;
      notes:=jsonb_build_array(note)||notes;
      -- JSON.stringify(notes,null,1) adds 12 bytes per four-field note plus two for the array.
      if octet_length(notes::text)+12*jsonb_array_length(notes)+2>100000
        or jsonb_array_length(notes)<>(select count(distinct lower(replace(
          regexp_replace(normalize(v->>'word',NFC),'\s+',' ','g'),'’',''''))) from jsonb_array_elements(notes) as x(v))
        then raise sqlstate 'PT400' using message='Duplicate or oversized notes'; end if;
    end if;
    settings:=jsonb_set(settings,'{wordNotes}',notes);
  elsif p_change='{"kind":"reset"}' then
    doc:=doc||'{"active":null,"sessions":{},"bookmarks":[]}';
    settings:=settings||'{"practiceAnswers":{},"practiceNext":{},"grammarReviewIds":[],"readingReviewIds":[]}';
  else
    raise sqlstate 'PT400' using message='Invalid settings action';
  end if;

  return voca_private.commit_study(p_key,p_expected,jsonb_set(doc,'{settings}',settings),'[]',action='reset');
end $$;

create function public.commit_voca_settings(p_key text,p_expected uuid,p_change jsonb)
returns jsonb language sql security invoker set search_path='' as $$
  select voca_private.commit_settings(p_key,p_expected,p_change)
$$;
revoke all on function voca_private.commit_settings(text,uuid,jsonb),
  public.commit_voca_settings(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function voca_private.commit_settings(text,uuid,jsonb),
  public.commit_voca_settings(text,uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
