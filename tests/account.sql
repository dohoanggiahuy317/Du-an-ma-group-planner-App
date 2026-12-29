\set ON_ERROR_STOP on
begin;
alter table auth.users add column email text, add column email_confirmed_at timestamptz, add column deleted_at timestamptz;
create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
\ir ../supabase/account.sql
do $$
declare
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
 x uuid:=gen_random_uuid(); y uuid:=gen_random_uuid(); s uuid:=gen_random_uuid(); impact jsonb;
begin
 assert not has_function_privilege('anon','public.delete_my_account(text,jsonb)','EXECUTE');
 insert into auth.users(id,email,email_confirmed_at) values(a,'a@example.com',now()),(b,'b@example.com',now()),(c,'c@example.com',now());
 insert into ma.users(id,name) values(a,'A'),(b,'B'),(c,'C');
 insert into ma.projects(id,title) values(x,'solo'),(y,'team');
 insert into ma.members(project,person,admin) values(x,a,true),(y,a,true),(y,b,false),(y,c,false);
 insert into ma.memories(project,source,occurrence,title,kind,guests,author) values(y,x,'old','old','film',jsonb_build_array(jsonb_build_object('id',a,'name','A')),a);
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('session_id',s)::text,true);
 set local role authenticated;
 begin perform public.delete_my_account(); assert false; exception when raise_exception then null;end;
 reset role;
 insert into auth.sessions values(s,a,null);
 set local role authenticated;
 impact:=public.delete_my_account();
 assert impact->'blocked'='["team"]'::jsonb;
 begin perform public.delete_my_account('a@example.com',impact);assert false; exception when raise_exception then null;end;
 reset role;
 delete from ma.members where person=c;
 set local role authenticated;
 begin perform public.delete_my_account('a@example.com',impact);assert false; exception when raise_exception then null;end;
 impact:=public.delete_my_account();
 assert impact->'transfer'='["team"]'::jsonb and impact#>>'{solo,0,title}'='solo';
 begin perform public.delete_my_account('b@example.com',impact);assert false; exception when raise_exception then null;end;
 assert public.delete_my_account('a@example.com',impact)->>'deleted'='true';
 reset role;
 assert not exists(select from auth.users where id=a);
 assert not exists(select from auth.sessions where id=s);
 assert not exists(select from ma.projects where id=x);
 assert exists(select from ma.members where person=b and project=y and admin);
 assert exists(select from ma.memories where project=y and author<>a and guests#>>'{0,name}'='Tài khoản đã xóa');
end$$;
rollback;
