-- Preview first. The confirmed request must match the current account and impact.
create or replace function ma_rpc.delete_my_account(confirmation text, expected jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  sid uuid := (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'session_id')::uuid;
  mail text;
  impact jsonb;
  affected uuid[];
  anon_id uuid := gen_random_uuid();
begin
  select u.email into mail from auth.users u
    where u.id=me and u.deleted_at is null and u.email_confirmed_at is not null
    and exists(select 1 from auth.sessions s where s.id=sid and s.user_id=me
      and (s.not_after is null or s.not_after>now())) for update;
  if nullif(mail,'') is null then raise exception 'Phiên đã hết hạn. Hãy đăng nhập lại.'; end if;
  perform 1 from ma.users where id=me for update;
  perform 1 from ma.projects p join ma.members m on m.project=p.id
    where m.person=me order by p.id for update of p;
  with summary as (
    select p.id,p.title,count(*) as n,bool_or(o.admin) as has_admin
    from ma.projects p join ma.members m on m.project=p.id and m.person=me
    left join ma.members o on o.project=p.id and o.person<>me
    group by p.id
  )
  select jsonb_build_object('account',me,
    'solo',coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title) order by id) filter(where has_admin is null),'[]'),
    'blocked',coalesce(jsonb_agg(title order by id) filter(where n>1 and not has_admin),'[]'),
    'transfer',coalesce(jsonb_agg(title order by id) filter(where n=1 and not has_admin),'[]')),
    array_agg(id) into impact,affected from summary;
  if confirmation is null then return impact; end if;
  if lower(btrim(confirmation))<>lower(mail) or expected is distinct from impact then
    raise exception 'Email hoặc dự án đã thay đổi. Hãy mở lại phần xóa tài khoản.';
  end if;
  if jsonb_array_length(impact->'blocked')>0 then raise exception 'Hãy cấp quyền Chủ thầu trước khi xóa tài khoản.'; end if;
  delete from ma.projects p where p.id=any(affected)
    and not exists(select 1 from ma.members where project=p.id and person<>me);
  update ma.members m set admin=true where m.project=any(affected) and m.person<>me
    and not exists(select 1 from ma.members o where o.project=m.project and o.person<>me and o.admin);
  delete from ma.rooms where me=any(guests);
  -- Preserve shared reports, including in projects previously left.
  update ma.memories h set author=case when author=me then anon_id else author end,
    guests=(select jsonb_agg(case when g->>'id'=me::text then
      jsonb_build_object('id',anon_id,'name','Tài khoản đã xóa') else g end order by pos)
      from jsonb_array_elements(h.guests) with ordinality as t(g,pos))
    where author=me or guests @> jsonb_build_array(jsonb_build_object('id',me));
  perform ma.signal(person) from (select distinct person from ma.members where person<>me and
    (project=any(affected) or project in (select project from ma.memories where author=anon_id or guests @> jsonb_build_array(jsonb_build_object('id',anon_id))))) others order by person;
  delete from auth.sessions where user_id=me;
  delete from auth.users where id=me;
  if not found then raise exception 'Không thể xóa tài khoản.'; end if;
  return jsonb_build_object('deleted',true);
end
$$;
revoke all on function ma_rpc.delete_my_account(text,jsonb) from public,anon;
grant execute on function ma_rpc.delete_my_account(text,jsonb) to authenticated;
create or replace function public.delete_my_account(confirmation text default null, expected jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$
  select ma_rpc.delete_my_account(confirmation,expected)
$$;
revoke all on function public.delete_my_account(text,jsonb) from public,anon;
grant execute on function public.delete_my_account(text,jsonb) to authenticated;
