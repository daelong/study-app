-- Only the answer delta crosses the network. Keep the existing profile and backup format.
create function voca_private.commit_practice(
  p_key text,p_expected uuid,p_subject text,p_number integer,p_pick integer,p_correct boolean,p_review boolean
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid:=voca_private.member();
  doc jsonb;
  settings jsonb;
  group_no int;
  slot int;
  original_size int:=case when p_subject='grammar' then 5 else 2 end;
  review_id int;
  review_key text:=p_subject||'ReviewIds';
  ids jsonb;
  patch jsonb;
  answers jsonb;
  prior jsonb;
  picks jsonb;
begin
  if (p_subject in ('grammar','reading') and p_number between 1 and 3000 and p_pick between 0 and 3)
      is not true or p_correct is null or p_review is null
    then raise sqlstate 'PT400' using message='Invalid practice answer'; end if;

  if p_expected is null then
    -- Same initial state as emptyProfile() when practice is the first action.
    doc:='{"settings":{"goal":20,"speed":1,"startDay":null,"theme":"system"},"active":null,"sessions":{},"bookmarks":[]}';
  else
    select profile into doc from public.voca_study_profiles
      where user_id=me and dataset_key=p_key and revision=p_expected;
    if not found then raise sqlstate 'PT409' using message='Version conflict'; end if;
  end if;

  -- Match questionId() in lib/practice.ts, retaining IDs from the original 150 groups.
  group_no:=(p_number-1)/20;
  slot:=(p_number-1)%20;
  review_id:=case when slot<original_size then group_no*original_size+slot+1
    else 150*original_size+group_no*(20-original_size)+slot-original_size+1 end;
  settings:=doc->'settings';
  select coalesce(jsonb_agg(id order by ord),'[]') into ids
    from jsonb_array_elements(settings->review_key) with ordinality as x(id,ord)
    where id<>to_jsonb(review_id);
  if not p_correct then ids:=ids||to_jsonb(review_id); end if;
  patch:=jsonb_build_object(review_key,ids);

  if not p_review then
    answers:=coalesce(settings->'practiceAnswers','{}');
    prior:=coalesce(answers->(group_no+1)::text,'{}');
    -- Missing slots in legacy 5- or 2-answer arrays become JSON nulls.
    select jsonb_agg(case when i=slot then to_jsonb(p_pick) else prior->p_subject->i end order by i)
      into picks from generate_series(0,19) i;
    patch:=patch||jsonb_build_object(
      'practiceAnswers',answers||jsonb_build_object((group_no+1)::text,prior||jsonb_build_object(p_subject,picks)),
      'practiceNext',coalesce(settings->'practiceNext','{}')||jsonb_build_object(p_subject,p_number%3000+1));
  end if;

  -- The shared commit checks the active edition, size limit and revision atomically.
  return voca_private.commit_study(p_key,p_expected,jsonb_set(doc,'{settings}',settings||patch),'[]',false);
end $$;

create function public.commit_voca_practice(
  p_key text,p_expected uuid,p_subject text,p_number integer,p_pick integer,p_correct boolean,p_review boolean
) returns jsonb language sql security invoker set search_path='' as $$
  select voca_private.commit_practice(p_key,p_expected,p_subject,p_number,p_pick,p_correct,p_review)
$$;
revoke all on function voca_private.commit_practice(text,uuid,text,integer,integer,boolean,boolean),
  public.commit_voca_practice(text,uuid,text,integer,integer,boolean,boolean) from public,anon,authenticated;
grant execute on function voca_private.commit_practice(text,uuid,text,integer,integer,boolean,boolean),
  public.commit_voca_practice(text,uuid,text,integer,integer,boolean,boolean) to authenticated;
notify pgrst, 'reload schema';
