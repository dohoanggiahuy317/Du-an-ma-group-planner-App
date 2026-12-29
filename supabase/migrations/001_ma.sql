begin;
create schema ma;
revoke all on schema ma from public,anon,authenticated;
create table ma.users(
 id uuid primary key references auth.users(id) on delete cascade,
 name text not null, zone text not null default 'Asia/Ho_Chi_Minh',
 birthday text default '', awards text[] not null default '{}', stats jsonb not null default '{}'
);
create table ma.projects(id uuid primary key default gen_random_uuid(), title text not null, anniversary date not null default current_date,spin jsonb);
create table ma.members(project uuid references ma.projects on delete cascade, person uuid references ma.users on delete cascade,
 admin boolean not null default false, city text default '',color text default '#fff9f0',hat text default 'leaf', primary key(project,person));
create index on ma.members(person);
create table ma.invites(token uuid primary key default gen_random_uuid(),project uuid references ma.projects on delete cascade,expires timestamptz not null default now()+interval '7 days');
create table ma.lists(id uuid primary key default gen_random_uuid(),project uuid not null references ma.projects on delete cascade,title text not null,kind text not null,icon text);
create table ma.items(id uuid primary key default gen_random_uuid(),list uuid not null references ma.lists on delete cascade,title text not null,details jsonb default '{}',created timestamptz default now());
create table ma.likes(item uuid references ma.items on delete cascade,person uuid references ma.users on delete cascade,primary key(item,person));
create table ma.plans(id uuid primary key default gen_random_uuid(),project uuid not null references ma.projects on delete cascade,title text not null,at_time timestamptz not null,place text,note text);
create table ma.links(plan uuid references ma.plans on delete cascade,item uuid references ma.items on delete cascade,primary key(plan,item));
-- No foreign key to items/plans: memories retain the original name and notes.
create table ma.memories(id uuid primary key default gen_random_uuid(),project uuid not null references ma.projects on delete cascade,source uuid not null,occurrence text not null,title text not null,kind text not null,guests jsonb not null,author uuid not null,rating integer check(rating between 1 and 10),note text,created timestamptz default now(),unique(project,occurrence));
create index on ma.memories(project,source);
create index on ma.items(list);
create index on ma.lists(project);
create index on ma.plans(project);
create index on ma.links(item);
-- Postgres Changes carries only a private revision. Fetch the authorized snapshot again.
create table public.ma_updates(person uuid primary key references auth.users on delete cascade,rev bigint not null default 1);
alter table public.ma_updates enable row level security;
revoke all on public.ma_updates from public,anon,authenticated;
grant select on public.ma_updates to authenticated;
create policy own_updates on public.ma_updates for select to authenticated using (person=(select auth.uid()));
alter publication supabase_realtime add table public.ma_updates;
create function ma.signal(who uuid) returns void language sql set search_path=pg_catalog,ma as $$
 insert into public.ma_updates(person) values(who) on conflict(person) do update set rev=ma_updates.rev+1;
$$;
create function ma.award(who uuid,prize text) returns void language sql set search_path=pg_catalog,ma as $$
 update ma.users set awards=array_append(awards,prize) where id=who and not prize=any(awards);
$$;
create function ma.bump(who uuid,k text) returns int language sql set search_path=pg_catalog,ma as $$
 update ma.users set stats=jsonb_set(stats,array[k],to_jsonb(coalesce((stats->>k)::int,0)+1)) where id=who returning (stats->>k)::int
$$;
create function ma.anniversary(pid uuid) returns void language plpgsql set search_path=pg_catalog,ma as $$ 
declare a date;
begin
 select anniversary into a from ma.projects where id=pid;
 update ma.users u set awards=awards||array['moon'] where id in(select person from ma.members where project=pid) and current_date>=a+100 and not 'moon'=any(awards);
 update ma.users u set awards=awards||array['wings'] where id in(select person from ma.members where project=pid) and current_date>=a+interval '1 year' and not 'wings'=any(awards);
end $$;
create function ma.snapshot(me uuid,pid uuid) returns jsonb language sql stable set search_path=pg_catalog,ma as $$
 select jsonb_build_object(
 'me',(select to_jsonb(u)-'birthday'||jsonb_build_object('birthday',u.birthday) from ma.users u where id=me),
 'projects',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'title',p.title) order by p.title,p.id) from ma.projects p join ma.members m on m.project=p.id where m.person=me),'[]'),
 'project',(select to_jsonb(p) from ma.projects p where id=pid),
 'members',coalesce((select jsonb_agg(to_jsonb(m)||jsonb_build_object('name',u.name,'zone',u.zone) order by u.name,u.id) from ma.members m join ma.users u on u.id=m.person where project=pid),'[]'),
 'invites',coalesce((select jsonb_agg(i order by expires desc) from ma.invites i where project=pid and expires>now() and exists(select 1 from ma.members where person=me and project=pid and admin)),'[]'),
 'lists',coalesce((select jsonb_agg(l order by l.title) from ma.lists l where project=pid),'[]'),
 'items',coalesce((select jsonb_agg(to_jsonb(i)||jsonb_build_object('likes',coalesce((select jsonb_agg(person) from ma.likes where item=i.id),'[]')) order by i.created desc) from ma.items i join ma.lists l on l.id=i.list where l.project=pid),'[]'),
 'plans',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('items',coalesce((select jsonb_agg(item) from ma.links where plan=p.id),'[]')) order by at_time) from ma.plans p where p.project=pid),'[]'),
 'memories',coalesce((select jsonb_agg(m order by created desc) from ma.memories m where project=pid),'[]'))
$$;
create function public.ghost(action text,p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=pg_catalog,ma as $$
declare
 me uuid:=auth.uid(); pid uuid:=nullif(p->>'project','')::uuid; obj uuid:=nullif(p->>'id','')::uuid;
 who uuid:=nullif(p->>'person','')::uuid; nm text:=left(btrim(p->>'title'),120); k text:=p->>'kind'; z text:=p->>'zone';
 boss boolean; g uuid[]; x uuid; lid uuid; src uuid; target uuid; cnt int; n int; a int;
 selected uuid[]; pool uuid[]; result uuid; latest text; occ text; localtime_ timestamp; birth boolean; split boolean; 
begin
 if me is null or p is null or length(p::text)>32000 then raise exception 'Vui lòng đăng nhập hoặc kiểm tra dữ liệu'; end if;
 if action='profile' then
  if not exists(select 1 from pg_timezone_names where name=z) or coalesce(nm,'')='' or coalesce(p->>'birthday','') !~ '^([0-1][0-9]-[0-3][0-9])?$' then raise exception 'Kiểm tra tên, ngày sinh và múi giờ';end if;
  insert into users(id,name,zone,birthday) values(me,left(nm,36),z,coalesce(p->>'birthday',''))
  on conflict(id) do update set name=excluded.name,zone=excluded.zone,birthday=excluded.birthday;
  perform signal(u.person) from (select distinct b.person from members b join members m using(project) where m.person=me union select me) u order by u.person;
  return '{}'::jsonb;
 end if;
 if action='read' then
  if not exists(select 1 from members where person=me and project=pid) then
   select project into pid from members where person=me order by project limit 1;
  end if;
  if pid is not null then perform anniversary(pid); end if;
  return snapshot(me,pid);
 end if;
 if not exists(select 1 from users where id=me) then raise exception 'Hãy tạo hồ sơ trước';end if;
 if action in ('create','settings','list','item','plan') and coalesce(nm,'')='' then raise exception 'Hãy nhập tên';end if;
 if action='create' then
  insert into projects(title) values(nm) returning id into pid;
  insert into members(project,person,admin) values(pid,me,true);
  perform award(me,'bow');perform signal(me);return jsonb_build_object('project',pid);
 end if;
 if action='join' then select project into pid from invites where token=obj;end if;
 -- Serialize target validation, role changes and completion within a project.
 perform 1 from projects where id=pid for update;
 if not found then raise exception 'Dự án hoặc lời mời không còn hiệu lực';end if;
 select admin into boss from members where person=me and project=pid;
 if action='join' then
  if not exists(select 1 from invites where token=obj and project=pid and expires>clock_timestamp()) then raise exception 'Link mời đã hết hạn';end if;
  insert into members(project,person) values(pid,me) on conflict do nothing;
  perform award(me,'bow');perform anniversary(pid);
 elsif boss is null then raise exception 'Bạn không còn trong dự án';
 elsif action in ('invite','revoke','settings','role','kick','deleteList','deletePlan') and not boss then raise exception 'Chỉ quản trị viên được phép';
 elsif action='invite' then
  insert into invites(project) values(pid) returning token into x;
  perform signal(me);return jsonb_build_object('token',x);
 elsif action='revoke' then delete from invites where project=pid and token=obj;
 elsif action='settings' then
  update projects set title=nm,anniversary=(p->>'date')::date where id=pid;
  perform anniversary(pid);
 elsif action='look' then
  if not (p->>'hat'=any(array['leaf','none','cap']||(select awards from users where id=me))) or p->>'hat' is null or coalesce(p->>'color','') !~ '^#[a-fA-F0-9]{6}$' then raise exception 'Phụ kiện chưa mở khóa';end if;
  update members set city=left(coalesce(p->>'city',''),90),hat=p->>'hat',color=p->>'color' where project=pid and person=me;
 elsif action='role' then
  if who=me then raise exception 'Không thể tự thay đổi quyền';end if;
  update members set admin=not admin where project=pid and person=who;
 elsif action in ('kick','leave') then
  if action='leave' then who:=me;elsif who=me then raise exception 'Hãy dùng Rời dự án';end if;
  if not exists(select 1 from members where project=pid and person=who) then raise exception 'Không tìm thấy thành viên';end if;
  delete from likes where person=who and item in(select i.id from items i join lists l on l.id=i.list where project=pid);
  delete from members where project=pid and person=who;
  if action='kick' then delete from invites where project=pid;end if;
  select count(*),count(*) filter(where admin) into cnt,a from members where project=pid;
  if cnt=0 then delete from projects where id=pid;
  elsif a=0 then
   update members set admin=true where project=pid and (cnt=1 or person=obj);
   if not found then raise exception 'Chọn quản trị viên mới';end if;
  end if;
  perform signal(who);
 elsif action='list' then
  if k not in ('film','food','place','game','book','music','other') then raise exception 'Mẫu không hợp lệ';end if;
  insert into lists(project,title,kind,icon) values(pid,nm,k,left(p->>'icon',8));
 elsif action='deleteList' then
  select count(distinct plan) into n from links join items on items.id=links.item where list=obj;
  if n is distinct from (p->>'count')::int then raise exception 'Số kế hoạch đã thay đổi, hãy thử lại';end if;
  delete from lists where project=pid and id=obj;
 elsif action='item' then
  lid:=(p->>'list')::uuid;
  if not exists(select 1 from lists where project=pid and id=lid) or jsonb_typeof(p->'details') is distinct from 'object' or exists(select 1 from jsonb_each(p->'details') e where jsonb_typeof(e.value)<>'string') then raise exception 'Kiểm tra danh sách và nội dung';end if;
  if obj is null then insert into items(list,title,details) values(lid,nm,p->'details');
  else update items set title=nm,details=p->'details' where id=obj and list=lid;
   if not found then raise exception 'Mục đã bị xóa';end if;
  end if;
 elsif action='plan' then
  if obj is null then insert into plans(project,title,at_time,place,note) values(pid,nm,(p->>'at')::timestamptz,p->>'place',p->>'note') returning id into obj;
  else update plans set title=nm,at_time=(p->>'at')::timestamptz,place=p->>'place',note=p->>'note' where project=pid and id=obj;
   if not found then raise exception 'Kế hoạch không tồn tại';end if;
   delete from links where plan=obj;
  end if;
  for x in select value::uuid from jsonb_array_elements_text(p->'items') loop
   if not exists(select 1 from items i join lists l on l.id=i.list where l.project=pid and i.id=x) then raise exception 'Mục không còn trong dự án';end if;
   insert into links values(obj,x);
  end loop;
 elsif action='deletePlan' then delete from plans where project=pid and id=obj;
 elsif action='deleteMemory' then delete from memories where id=obj and project=pid and (author=me or boss);
 elsif action in ('like','deleteItem') then
  if not exists(select 1 from items i join lists l on l.id=i.list where l.project=pid and i.id=obj) then raise exception 'Không tìm thấy mục';end if;
  if action='like' then
   if (p->>'on')::boolean then insert into likes values(obj,me) on conflict do nothing;
   else delete from likes where item=obj and person=me;end if;
  else
   if (select count(*) from links where item=obj) is distinct from (p->>'count')::int then raise exception 'Kế hoạch liên kết đã thay đổi, hãy xác nhận lại';end if;
   delete from items where id=obj;
   update projects set spin=null where id=pid and spin->>'item'=obj::text;
  end if;
 elsif action in ('spin','match','finish') then
  select array_agg(distinct value::uuid order by value::uuid) into g from jsonb_array_elements_text(p->'guests');
  if coalesce(cardinality(g),0)=0 or cardinality(g)<>(select count(*) from members where project=pid and person=any(g)) then raise exception 'Chọn người tham gia hợp lệ';end if;
  if action='spin' then
   select array_agg(distinct value::uuid) into pool from jsonb_array_elements_text(p->'pool');
   select i.id into result from items i join lists l on l.id=i.list where l.project=pid and i.id=any(pool) order by random() limit 1;
   if result is null then raise exception 'Không có mục phù hợp';end if;
   update projects set spin=jsonb_build_object('id',gen_random_uuid(),'item',result,'by',me,'at',now()) where id=pid;
   perform award(me,'dice');
  elsif action='match' then
   if cardinality(g)>=2 and me=any(g) and exists(select 1 from items i join lists l on l.id=i.list where i.id=obj and l.project=pid) and (select count(*) from likes where item=obj and person=any(g))=cardinality(g) then
    perform award(x1,'heart') from unnest(g) x1;
   end if;
  else
   src:=obj;
   select i.title,l.kind into nm,k from items i join lists l on i.list=l.id where l.project=pid and i.id=src;
   if not found then
    select title,'other' into nm,k from plans where project=pid and id=src and not exists(select 1 from links where plan=src);
    if not found then raise exception 'Chọn hoạt động cụ thể';end if;
   end if;
   select id::text into latest from memories where project=pid and source=src order by created desc limit 1;
   if coalesce(latest,'')<>coalesce(p->>'previous','') then raise exception 'Hoạt động này vừa được ghi nhận. Kiểm tra album nhé!';end if;
   occ:=src::text||':'||coalesce(latest,'first');
   insert into memories(project,source,occurrence,title,kind,guests,author,rating,note)
    select pid,src,occ,nm,k,jsonb_agg(jsonb_build_object('id',id,'name',name)),me,nullif(p->>'rating','')::int,left(p->>'note',1500) from users where id=any(g);
   select bool_or(birthday=to_char(now() at time zone zone,'MM-DD')),count(distinct (now() at time zone zone)::date)>1 into birth,split from users where id=any(g);
   foreach x in array g loop
    select now() at time zone zone into localtime_ from users where id=x;
    n:=bump(x,'total');cnt:=bump(x,k);
    perform award(x,'sprout');
    if n in(10,50,100) then perform award(x,case n when 10 then 'flower' when 50 then 'star' else 'crown' end);end if;
    if cnt=5 and k in ('film','game','food','place','book') then perform award(x,k);end if;
    if k='music' and cnt=10 then perform award(x,'music');end if;
    if k='film' then
     if cnt=10 then perform award(x,'glasses');elsif cnt=50 then perform award(x,'director');end if;
     if bump(x,'repeat:'||lower(trim(nm)))=3 then perform award(x,'repeat');end if;
    end if;
    if extract(hour from localtime_)<4 then perform award(x,'owl');end if;
    if to_char(localtime_,'MM-DD') in ('12-24','12-25') then perform award(x,'xmas');end if;
    if birth then perform award(x,'cake');end if;
    if split then perform award(x,'ufo');end if;
   end loop;
  end if;
 else raise exception 'Thao tác không hợp lệ';end if;
 perform signal(person) from members where project=pid order by person;
 return jsonb_build_object('project',pid);
end $$;
revoke all on function public.ghost(text,jsonb) from public,anon;
grant execute on function public.ghost(text,jsonb) to authenticated;
commit;
