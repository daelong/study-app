-- Deploy the file-backed app first. Existing books remain in the private archive.
-- Preserve the active key and seed so profiles and encrypted pending ratings still work.
alter table voca_private.course add column seed bytea;
update voca_private.course c set seed=e.seed
  from voca_private.editions e where e.dataset_key=c.dataset_key;
alter table voca_private.course
  alter column seed set not null,
  alter column seed set default extensions.gen_random_bytes(32),
  drop constraint course_dataset_key_fkey,
  add constraint course_key_format check (dataset_key ~ '^[a-f0-9]{64}$');

-- A fresh database needs only the stable progress key from lib/grade9-order.json.
insert into voca_private.course(slug,dataset_key)
values ('grade9','9d45e1120991af0a2ba6f1b2af84e943137b2662ef1c491c3e96bf260eefe443')
on conflict (slug) do nothing;

revoke all on function public.voca_course_book(text) from public,anon,authenticated;

-- Keep the existing catalog signature and ACL for metadata-only callers.
create or replace function voca_private.catalog(p_key text, p_dataset jsonb, download boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  me uuid:=voca_private.member();
begin
  if download is not false or p_key is not null or p_dataset is not null then
    raise insufficient_privilege using message='Read-only course metadata';
  end if;
  return (
    select jsonb_build_object(
      'course',c.slug,'active',c.dataset_key,
      'admin',exists(select from voca_private.admins where user_id=me),
      'secret',encode(sha256(c.seed||uuid_send(me)),'hex'),'revision',p.revision
    ) from voca_private.course c
    left join public.voca_study_profiles p on p.user_id=me and p.dataset_key=c.dataset_key
    where c.slug='grade9'
  );
end $$;
notify pgrst, 'reload schema';
