begin;
create index ma_invites_project_idx on ma.invites(project);
create index ma_likes_person_idx on ma.likes(person);
-- Expose only the invoker entry point. Keep privileged operations in a non-API schema.
create schema ma_rpc;
revoke all on schema ma_rpc from public, anon, authenticated;
grant usage on schema ma_rpc to authenticated;
alter function public.ghost(text,jsonb) set schema ma_rpc;
revoke all on function ma_rpc.ghost(text,jsonb) from public, anon;
grant execute on function ma_rpc.ghost(text,jsonb) to authenticated;
create function public.ghost(action text,p jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$
 select ma_rpc.ghost(action,p)
$$;
revoke all on function public.ghost(text,jsonb) from public,anon;
grant execute on function public.ghost(text,jsonb) to authenticated;
commit;
