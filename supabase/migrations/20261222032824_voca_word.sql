-- Keep word actions small on the wire. The same revision guards the profile and rating log.
create function voca_private.commit_word(p_key text,p_expected uuid,p_change jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid:=voca_private.member();
  doc jsonb;
  current_track bigint;
  action text:=p_change->>'kind';
  deck text:=p_change->>'mode';
  sid text:=p_change->>'sessionId';
  cards jsonb:=p_change->'queue';
  entry jsonb;
  word text:=p_change->>'wordId';
  marks jsonb;
  item jsonb:=p_change->'event';
  discard jsonb:=p_change->'discard';
  events jsonb:='[]';
begin
  if p_expected is null then
    doc:='{"settings":{"goal":20,"speed":1,"startDay":null,"theme":"system"},"active":null,"sessions":{},"bookmarks":[]}';
  else
    select profile,track into doc,current_track from public.voca_study_profiles
      where user_id=me and dataset_key=p_key and revision=p_expected;
    if not found then raise sqlstate 'PT409' using message='Version conflict'; end if;
  end if;

  if action in ('start','resume') then
    if (deck in ('new','review','retry','hard','weak','day','bookmark')
        and jsonb_typeof(p_change->'sessionId')='string' and sid ~ '^[0-9a-f]{32}$') is not true
      then raise sqlstate 'PT400' using message='Invalid session'; end if;
    if action='start' then
      if (p_change-array['kind','mode','sessionId','studyDate','queue']='{}'
          and p_change->>'studyDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          and pg_input_is_valid(p_change->>'studyDate','date') and jsonb_typeof(cards)='array') is not true
        then raise sqlstate 'PT400' using message='Invalid session start'; end if;
      if jsonb_array_length(cards) not between 1 and 3000 or jsonb_array_length(cards)<>(
        select count(distinct w) from jsonb_array_elements(cards) w
        where jsonb_typeof(w)='string' and w#>>'{}' ~ '^[0-9]{4}$' and w#>>'{}' between '0001' and '3000'
      ) then raise sqlstate 'PT400' using message='Invalid word queue'; end if;
      if exists(select from jsonb_each(doc->'sessions') where value->>'id'=sid)
        or exists(select from voca_private.ratings where track=current_track and session_id=sid::uuid)
        then raise sqlstate 'PT409' using message='Session already exists'; end if;
      entry:=jsonb_build_object('id',sid,'mode',deck,'studyDate',p_change->'studyDate',
        'queue',cards,'ratedIds','[]'::jsonb,'cursor',0,'revealed',false);
      doc:=jsonb_set(doc,array['sessions',deck],entry);
    else
      if p_change-array['kind','mode','sessionId']<>'{}'
        then raise sqlstate 'PT400' using message='Invalid session resume'; end if;
      if doc->'sessions'->deck->>'id' is distinct from sid
        then raise sqlstate 'PT409' using message='Session changed'; end if;
    end if;
    doc:=jsonb_set(doc,'{active}',to_jsonb(deck));
  elsif action='bookmark' then
    if (p_change-array['kind','wordId','marked']='{}' and jsonb_typeof(p_change->'marked')='boolean'
        and jsonb_typeof(p_change->'wordId')='string' and word ~ '^[0-9]{4}$'
        and word between '0001' and '3000') is not true
      then raise sqlstate 'PT400' using message='Invalid bookmark'; end if;
    marks:=doc->'bookmarks';
    if p_change->'marked'='false' then marks:=marks-word;
    elsif not marks ? word then marks:=marks||to_jsonb(word); end if;
    doc:=jsonb_set(doc,'{bookmarks}',marks);
  elsif action='rating' then
    if (p_change-array['kind','event','cursor','discard']='{}' and jsonb_typeof(item)='array'
        and jsonb_typeof(discard)='array' and discard <@ '["new","hard"]'::jsonb) is not true
      then raise sqlstate 'PT400' using message='Invalid rating'; end if;
    if (jsonb_array_length(item)=4 and jsonb_typeof(item->0)='string' and item->>0 ~ '^[0-9a-f]{32}$'
        and (item->1)::text ~ '^[1-9][0-9]{0,3}$' and item->1<='3000'::jsonb
        and (item->2)::text ~ '^[0-2]$' and (item->3)::text ~ '^-?[0-9]{1,15}$'
        and item->3 between '-62135596800000'::jsonb and '253402268399999'::jsonb) is not true
      then raise sqlstate 'PT400' using message='Invalid rating event'; end if;

    -- The learner may have switched or replaced this session while the device was offline.
    select key,value into deck,entry from jsonb_each(doc->'sessions') where value->>'id'=item->>0;
    if discard<>'[]' and (deck is null or deck is distinct from doc->>'active' or discard ? deck)
      then raise sqlstate 'PT400' using message='Invalid session removal'; end if;
    if entry is null then
      if p_change->'cursor' is distinct from 'null'::jsonb
        then raise sqlstate 'PT409' using message='Session changed'; end if;
    else
      word:=lpad(item->>1,4,'0');
      if entry->'ratedIds' ? word then raise sqlstate 'PT409' using message='Duplicate rating'; end if;
      if (entry->'queue' ? word and (p_change->'cursor')::text ~ '^[0-9]{1,4}$'
          and p_change->'cursor'<to_jsonb(jsonb_array_length(entry->'queue'))
          and entry->>'studyDate'=to_char(to_timestamp((item->>3)::bigint/1000.0)
            at time zone 'Asia/Seoul','YYYY-MM-DD')) is not true
        then raise sqlstate 'PT400' using message='Invalid session rating'; end if;
      entry:=entry||jsonb_build_object('ratedIds',(entry->'ratedIds')||to_jsonb(word),
        'cursor',p_change->'cursor','revealed',false);
      doc:=jsonb_set(doc,array['sessions',deck],entry);
      if discard ? 'new' then doc:=doc#-'{sessions,new}'; end if;
      if discard ? 'hard' then doc:=doc#-'{sessions,hard}'; end if;
    end if;
    events:=jsonb_build_array(item);
  else
    raise sqlstate 'PT400' using message='Unknown word action';
  end if;
  return voca_private.commit_study(p_key,p_expected,doc,events,false);
end $$;

create function public.commit_voca_word(p_key text,p_expected uuid,p_change jsonb)
returns jsonb language sql security invoker set search_path='' as $$
  select voca_private.commit_word(p_key,p_expected,p_change)
$$;
revoke all on function voca_private.commit_word(text,uuid,jsonb),
  public.commit_voca_word(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function voca_private.commit_word(text,uuid,jsonb),
  public.commit_voca_word(text,uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
