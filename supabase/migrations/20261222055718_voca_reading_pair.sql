-- Grade both questions in one transaction. A failed second answer rolls back the first.
create function public.commit_voca_reading_pair(
  p_key text,p_expected uuid,p_number integer,p_pick integer,p_correct boolean,
  p_second_pick integer,p_second_correct boolean,p_review boolean
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  first_result jsonb;
begin
  -- Each group of 20 has shared passages at 1–2, 6–7 and 8–9.
  if (p_number between 1 and 3000 and p_number%20 in (1,6,8)) is not true
    then raise sqlstate 'PT400' using message='Invalid reading pair'; end if;
  first_result:=voca_private.commit_practice(
    p_key,p_expected,'reading',p_number,p_pick,p_correct,p_review);
  return voca_private.commit_practice(
    p_key,(first_result->>'revision')::uuid,'reading',p_number+1,p_second_pick,p_second_correct,p_review);
end $$;
revoke all on function public.commit_voca_reading_pair(text,uuid,integer,integer,boolean,integer,boolean,boolean)
  from public,anon,authenticated;
grant execute on function public.commit_voca_reading_pair(text,uuid,integer,integer,boolean,integer,boolean,boolean)
  to authenticated;
notify pgrst, 'reload schema';
