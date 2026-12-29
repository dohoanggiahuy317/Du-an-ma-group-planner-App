-- Additive changes only. Existing outfits, achievements and project content survive.
begin;
alter table ma.members add column gear jsonb not null default '{}', add column hide_city boolean not null default false;
alter table ma.users add column outfits jsonb not null default '{}';
alter table ma.rooms add column archived uuid[] not null default '{}';
-- Existing lifetime counters include visits even if an old project has been removed.
update ma.users u set stats=stats||coalesce((select jsonb_object_agg('town:'||key,value) from jsonb_each(u.stats) where key in ('food','film','place','game','book','music','other')),'{}');
with counts as (select g->>'id' person,m.kind,count(*)::int n from ma.memories m cross join lateral jsonb_array_elements(m.guests) g where m.symbol='☕' or m.category~*'cà phê|cafe|coffee' group by 1,2),
fix as (select u.id,jsonb_object_agg('town:'||c.kind,greatest(0,coalesce((u.stats->>c.kind)::int,0)-c.n))||jsonb_build_object('town:coffee',sum(n)) v from ma.users u join counts c on u.id::text=c.person group by u.id)
update ma.users u set stats=u.stats||fix.v from fix where u.id=fix.id;
alter table ma.members add column editing uuid, add column edit_token uuid, add column edit_until timestamptz;
create or replace function ma.snapshot(me uuid,pid uuid) returns jsonb language sql stable set search_path=pg_catalog,ma as $$
select jsonb_build_object(
'me',(select to_jsonb(u) from users u where id=me),
'projects',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'title',p.title) order by p.title,p.id) from projects p join members m on m.project=p.id where m.person=me),'[]'),
'project',(select to_jsonb(p)-'spin' from projects p where id=pid),
'prefs',coalesce((select prefs from members where project=pid and person=me),'{}'),
'members',coalesce((select jsonb_agg((to_jsonb(m)-'prefs'-'edit_token')||jsonb_build_object('name',u.name,'zone',u.zone,'city',case when m.hide_city then '' else u.city end) order by u.name,u.id) from members m join users u on u.id=m.person where project=pid),'[]'),
'invites',coalesce((select jsonb_agg(i order by expires desc) from invites i where project=pid and expires>now() and exists(select 1 from members where person=me and project=pid and admin)),'[]'),
'lists',coalesce((select jsonb_agg(l order by l.title) from lists l where project=pid),'[]'),
'items',coalesce((select jsonb_agg(to_jsonb(i)||jsonb_build_object('likes','[]'::jsonb) order by i.created desc) from items i join lists l on l.id=i.list where l.project=pid),'[]'),
'plans',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('steps',coalesce((select jsonb_agg(s order by s.pos,s.id) from links s where plan=p.id),'[]'),'items',array(select item from links where plan=p.id and item is not null)) order by p.at_time) from plans p where p.project=pid),'[]'),
'memories',coalesce((select jsonb_agg(to_jsonb(m)||jsonb_build_object('reviews',coalesce((select jsonb_agg(r) from reviews r where memory=m.id),'[]')) order by created desc,id) from memories m where project=pid),'[]'),
'recent',coalesce((select jsonb_agg(h) from (select distinct on (i.id) i.id,i.title,r.kind,r.updated from rooms r cross join lateral unnest(r.results) result_id join items i on i.id=result_id join lists l on l.id=i.list where r.project=pid and me=any(r.guests) and not l.archived and r.updated>now()-interval '7 days' order by i.id,r.updated desc) h),'[]'),
'rooms',coalesce((select jsonb_agg((to_jsonb(r)-'archived')||jsonb_build_object(
 'hidden',me=any(r.archived),
 'pool',array(select v from unnest(r.pool) v join items i on i.id=v),
 'votes',coalesce((select jsonb_object_agg(item,vote) from votes where room=r.id and person=me),'{}'),
 'progress',(select jsonb_object_agg(g,(select count(*) from votes where room=r.id and person=g and vote<>'later')) from unnest(r.guests) g)
 ) order by updated desc) from rooms r where r.project=pid and me=any(r.guests) and (kind='match' or updated>now()-interval '30 minutes')),'[]'))
$$;
create or replace function ma_rpc.ghost(action text,p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=pg_catalog,ma as $$
declare
 me uuid:=auth.uid(); pid uuid:=nullif(p->>'project','')::uuid; obj uuid:=nullif(p->>'id','')::uuid;
 who uuid:=nullif(p->>'person','')::uuid; nm text:=left(btrim(p->>'title'),120); k text:=p->>'kind'; z text:=p->>'zone';
 r rooms%rowtype; step links%rowtype; rowdata jsonb; entry jsonb; reportdata jsonb; allowed text[]; msg text; idx int; sid uuid; orig uuid; boss boolean; g uuid[]; x uuid; lid uuid; src uuid; target uuid; cnt int; n int; a int;
 selected uuid[]; pool uuid[]; result uuid; latest text; occ text; localtime_ timestamp; birth boolean; split boolean; 
begin
 if me is null or p is null or length(p::text)>32000 then raise exception 'Vui lòng đăng nhập hoặc kiểm tra dữ liệu'; end if;
 if action='profile' then
  if not exists(select 1 from pg_timezone_names where name=z) or coalesce(nm,'')='' or coalesce(p->>'birthday','') !~ '^([0-1][0-9]-[0-3][0-9])?$' then raise exception 'Kiểm tra tên, ngày sinh và múi giờ';end if;
  insert into users(id,name,zone,birthday) values(me,left(nm,36),z,coalesce(p->>'birthday',''))
  on conflict(id) do update set name=excluded.name,zone=excluded.zone,birthday=excluded.birthday;
  if p ? 'hideCity' then update members set hide_city=(p->>'hideCity')::boolean where project=pid and person=me; end if;
  if p ? 'city' then update users set city=left(coalesce(p->>'city',''),90) where id=me; end if;
  perform signal(u.person) from (select distinct b.person from members b join members m using(project) where m.person=me union select me) u order by u.person;
  return '{}'::jsonb;
 end if;
 if action='read' then
  if pid is null and coalesce(p->>'project','')='' and not coalesce((p->>'picker')::boolean,false) then
   select project into pid from members where person=me order by project limit 1;
  end if;
  if pid is not null then
   perform 1 from projects where id=pid for share;
   if not exists(select 1 from members where person=me and project=pid) then
    select reason into msg from departures where person=me and project=pid;
    return snapshot(me,null)||jsonb_build_object('lost',coalesce(msg,'Bạn không còn quyền truy cập dự án này.'));
   end if;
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
 elsif action in ('invite','revoke','settings','role','kick','deleteList','deletePlan','demolish') and not boss then raise exception 'Bạn cần quyền Chủ thầu';
 elsif action='invite' then
  insert into invites(project) values(pid) returning token into x;
  perform signal(person) from members where project=pid and admin order by person;return jsonb_build_object('token',x);
 elsif action='revoke' then delete from invites where project=pid and token=obj;
 elsif action='settings' then
  update projects set title=nm,anniversary=(p->>'date')::date where id=pid;
  perform anniversary(pid);
 elsif action='demolish' then
  if p->>'confirm' is distinct from pid::text then raise exception 'Cần xác nhận phá dỡ';end if;
  insert into departures select person,pid,'Dự án này đã bị xóa.' from members where project=pid on conflict(person,project) do update set reason=excluded.reason;
  perform signal(person) from members where project=pid order by person;
  delete from projects where id=pid;return '{}'::jsonb;
 elsif action='prefs' then
  if not exists(select 1 from lists where project=pid and id::text=p->>'key') or jsonb_typeof(p->'value') is distinct from 'object' or length((p->'value')::text)>4000 or length(p->>'key')>60 then raise exception 'Tùy chọn không hợp lệ';end if;
  update members set prefs=jsonb_set(prefs,array[p->>'key'],p->'value') where person=me and project=pid;
  perform signal(me); return '{}'::jsonb;
 elsif action='editing' then
  if obj is null or who is null then raise exception 'Thiếu mã phiên sửa';end if;
  if coalesce((p->>'active')::boolean,false) then
   if not exists(select 1 from plans where id=obj and project=pid and closed is null) then return '{}'::jsonb;end if;
   update members set editing=obj,edit_token=who,edit_until=now()+interval '100 seconds' where project=pid and person=me;
  else
   update members set editing=null,edit_token=null,edit_until=null where project=pid and person=me and editing=obj and edit_token=who;
   if not found then return '{}'::jsonb; end if;
  end if;
  perform signal(person) from members where project=pid and person<>me order by person;
  return '{}'::jsonb;
 elsif action='archiveRoom' then
  update rooms set archived=case when coalesce((p->>'hidden')::boolean,true) then array_append(array_remove(archived,me),me) else array_remove(archived,me) end
  where project=pid and id=obj and me=any(guests);
  perform signal(me); return '{}'::jsonb;
 elsif action='removeOutfit' then
  update users set outfits=outfits-(p->>'slot') where id=me and p->>'slot' in ('1','2','3','4','5','6');
  perform signal(me); return '{}'::jsonb;
 elsif action='look' then
  select awards||array['none','leaf','cap','helmet','orange','lime','hammer','blue','safety','pink','violet','teal','red','navy','whitehat','mint','smile','sleep','wink','surprise','blush','scarf','tie','headset','cat','bat','cup','pencil','wrench','torch','panda','kitten','duck','spark','bubble','cloud','rose','horns','patch','shades','cookie','controller','satchel','bandana'] into allowed from users where id=me;
  if not (array[coalesce(p->>'hat',''),coalesce(p->>'glasses','none'),coalesce(p->>'tool','none'),coalesce(p->>'vest','orange')]<@allowed) or coalesce(p->>'color','') !~ '^#[a-fA-F0-9]{6}$' then raise exception 'Phụ kiện chưa mở khóa';end if;
  entry:=coalesce(p->'gear','{}');
  if jsonb_typeof(entry)<>'object' or exists(select 1 from jsonb_each_text(entry) e where e.key not in ('back','face','ears','hair','neck','leftHand','aura','pet') or e.value is null or not e.value=any(allowed)) then raise exception 'Phụ kiện chưa mở khóa';end if;
  if p ? 'slot' then
   if coalesce(p->>'slot','') not in ('1','2','3','4','5','6') then raise exception 'Chọn ô lưu';end if;
   update users set outfits=jsonb_set(outfits,array[p->>'slot'],jsonb_build_object('hat',p->>'hat','vest',p->>'vest','tool',p->>'tool','glasses',p->>'glasses','gear',entry,'color',p->>'color')) where id=me;
   perform signal(me);return '{}'::jsonb;
  end if;
  update members set gear=coalesce(p->'gear',gear),hat=p->>'hat',color=p->>'color',vest=coalesce(p->>'vest','orange'),glasses=coalesce(p->>'glasses','none'),tool=coalesce(p->>'tool','none') where project=pid and person=me;
 elsif action='role' then
  if who=me then raise exception 'Không thể tự thay đổi quyền';end if;
  if jsonb_typeof(p->'admin') is distinct from 'boolean' then raise exception 'Tải lại ứng dụng để cập nhật quyền';end if;
  update members set admin=(p->>'admin')::boolean where project=pid and person=who;
  if not found then raise exception 'Thành viên đã rời dự án';end if;
 elsif action in ('kick','leave') then
  if action='leave' then who:=me;elsif who=me then raise exception 'Hãy dùng Rời dự án';end if;
  if not exists(select 1 from members where project=pid and person=who) then raise exception 'Không tìm thấy thành viên';end if;
  if (select count(*) from members where project=pid)=1 then raise exception 'Hãy dùng Phá dỡ dự án';end if;
  insert into departures values(who,pid,case when action='leave' then 'Đã rời dự án.' else 'Bạn không còn quyền truy cập dự án này.' end) on conflict(person,project) do update set reason=excluded.reason;
  delete from rooms where project=pid and who=any(guests);
  delete from likes where person=who and item in(select i.id from items i join lists l on l.id=i.list where project=pid);
  delete from members where project=pid and person=who;
  if action='kick' then delete from invites where project=pid;end if;
  select count(*),count(*) filter(where admin) into cnt,a from members where project=pid;
  if cnt=0 then delete from projects where id=pid;
  elsif a=0 then
   update members set admin=true where project=pid and (cnt=1 or person=obj);
   if not found then raise exception 'Chọn Chủ thầu mới';end if;
  end if;
  perform signal(who);
 elsif action='list' then
  if k is null or k not in ('film','food','place','game','book','music','other') then raise exception 'Mẫu không hợp lệ';end if;
  if obj is null then
   insert into lists(project,title,kind,icon,tint) values(pid,nm,k,left(p->>'icon',16),left(p->>'tint',7));
  else
   update lists set title=nm,icon=left(p->>'icon',16),tint=left(p->>'tint',7) where project=pid and id=obj;
   if not found then raise exception 'Hạng mục đã bị xóa';end if;
  end if;
 elsif action='archive' then update lists set archived=(p->>'archived')::boolean where project=pid and id=obj;
 elsif action='deleteList' then
  select count(distinct plan) into n from links join items on items.id=links.item where list=obj and exists(select 1 from lists where id=obj and project=pid);
  if n is distinct from (p->>'count')::int then raise exception 'Số công trình đã thay đổi, hãy thử lại';end if;
  delete from lists where project=pid and id=obj;
 elsif action='item' then
  lid:=(p->>'list')::uuid;
  if not exists(select 1 from lists where project=pid and id=lid and (obj is not null or not archived)) or jsonb_typeof(p->'details') is distinct from 'object' or exists(select 1 from jsonb_each(p->'details') e where jsonb_typeof(e.value)<>'string') then raise exception 'Kiểm tra hạng mục và nội dung';end if;
  if obj is null then insert into items(list,title,details) values(lid,nm,p->'details');
  else update items set title=nm,details=p->'details' where id=obj and list=lid;
   if not found then raise exception 'Mục đã bị xóa';end if;update plans set title=nm where auto_item=obj and project=pid and closed is null;
  end if;
 elsif action='attach' then
  if not exists(select 1 from items i join lists l on l.id=i.list where l.project=pid and i.id=obj and not l.archived) then raise exception 'Mục không khả dụng';end if;
  for target in select value::uuid from jsonb_array_elements_text(p->'plans') loop
   if not exists(select 1 from plans where id=target and project=pid and closed is null) then raise exception 'Công trình không khả dụng';end if;
   insert into links(plan,item,pos) values(target,obj,(select coalesce(max(pos),0)+1 from links where plan=target)) on conflict do nothing;
  end loop;
 elsif action='plan' then
  if obj is null then insert into plans(project,title,at_time,place,note) values(pid,nm,(p->>'at')::timestamptz,p->>'place',p->>'note') returning id into obj;
  else
   update plans set title=nm,at_time=(p->>'at')::timestamptz,place=p->>'place',note=p->>'note' where project=pid and id=obj and closed is null;
   if not found then raise exception 'Công trình không còn chỉnh sửa được';end if;
  end if;
  selected:='{}';idx:=0;
  for entry in select value from jsonb_array_elements(coalesce(p->'steps',(select jsonb_agg(jsonb_build_object('item',value)) from jsonb_array_elements_text(p->'items')),'[]')) loop
   idx:=idx+1;sid:=(entry->>'id')::uuid;src:=(entry->>'item')::uuid;lid:=(entry->>'list')::uuid;
   if sid is not null and not exists(select 1 from links where id=sid and plan=obj and item is not distinct from src) then raise exception 'Hoạt động đã thay đổi';end if;
   if src is not null and not exists(select 1 from items i join lists l on l.id=i.list where i.id=src and l.project=pid and (sid is not null or not archived)) then raise exception 'Mục không khả dụng';end if;
   if src is null and coalesce(trim(entry->>'label'),'')='' then raise exception 'Nhập tên hoạt động';end if;
   if src is null and lid is not null then
    if not exists(select 1 from lists where id=lid and project=pid and not archived) then raise exception 'Hạng mục không khả dụng';end if;
    insert into items(list,title) values(lid,left(trim(entry->>'label'),120)) returning id into src;
   end if;
   if sid is null then insert into links(plan,item) values(obj,src) returning id into sid;end if;
   update links set item=src,label=case when src is null then left(entry->>'label',120) end,scheduled=(entry->>'scheduled')::timestamptz,pos=idx where id=sid and plan=obj;
   selected:=array_append(selected,sid);
  end loop;
  if exists(select 1 from links l join memories m on m.step_id=l.id where l.plan=obj and not l.id=any(selected)) then raise exception 'Không thể gỡ mục đã nghiệm thu';end if;
  delete from links where plan=obj and not id=any(selected);
  update plans set auto_item=(select item from links where plan=obj and item=(p->>'auto_item')::uuid) where id=obj;
  update plans p1 set title=i.title from items i where p1.id=obj and p1.auto_item=i.id;
 elsif action='deletePlan' then delete from plans where project=pid and id=obj and closed is null;

 elsif action='deleteItem' then
   if not exists(select 1 from items i join lists l on l.id=i.list where l.project=pid and i.id=obj) then raise exception 'Không tìm thấy mục';end if;
   if (select count(*) from links where item=obj) is distinct from (p->>'count')::int then raise exception 'Công trình liên kết đã thay đổi, hãy xác nhận lại';end if;
   delete from items where id=obj;
 elsif action='review' then
  if not exists(select 1 from memories where id=obj and project=pid and guests @> jsonb_build_array(jsonb_build_object('id',me))) then raise exception 'Chỉ người tham gia được đánh giá';end if;
  insert into reviews values(obj,me,nullif(p->>'stars','')::int,left(p->>'body',1200))
  on conflict(memory,person) do update set stars=excluded.stars,body=excluded.body;
 elsif action in ('room','vote','draw') then
  if action='room' then
   select array_agg(distinct value::uuid order by value::uuid) into g from jsonb_array_elements_text(p->'guests');
   if g is null or not me=any(g) or cardinality(g)<>(select count(*) from members where project=pid and person=any(g)) or (k='match' and cardinality(g)<2) then raise exception 'Kiểm tra người tham gia';end if;
   select array_agg(i.id order by random()) into pool from items i join lists l on l.id=i.list where l.project=pid and not l.archived and (p->'lists') ? l.id::text and (not coalesce((p->>'fresh')::boolean,false) or not exists(select 1 from memories m where m.project=pid and m.source=i.id));
   if pool is null then raise exception 'Không có hoạt động phù hợp';end if;
   delete from rooms where project=pid and kind='draw' and updated<now()-interval '7 days';
   insert into rooms(project,kind,guests,pool) values(pid,k,g,pool) returning * into r;
  else
   select * into r from rooms where id=obj and project=pid and me=any(guests);
   if not found then raise exception 'Phiên không khả dụng';end if;
   if action='vote' then
    src:=(p->>'item')::uuid;
    if r.kind<>'match' or src is null or not src=any(r.pool) or not exists(select 1 from items where id=src) or p->>'vote' is null then raise exception 'Thẻ không còn khả dụng';end if;
    insert into votes values(r.id,me,src,p->>'vote') on conflict(room,person,item) do update set vote=excluded.vote where votes.vote='later';
    if not src=any(r.results) and (select count(*) from votes where room=r.id and item=src and vote='yes')>cardinality(r.guests)/2 then
     update rooms set results=array_append(results,src) where id=r.id;
     perform award(x1,'heart') from unnest(r.guests) x1;
    end if;
    update rooms set updated=clock_timestamp() where id=r.id;
   else
    if r.kind<>'draw' or r.updated<=clock_timestamp()-interval '30 minutes' then raise exception 'Phiên đã kết thúc';end if;
    if cardinality(r.results) is distinct from (p->>'turn')::int then return jsonb_build_object('room',r.id);end if;
    select id into result from items where id=any(r.pool) and not id=any(r.results) order by random() limit 1;
    if result is null then raise exception 'Đã bốc hết';end if;
    update rooms set results=array_append(results,result),effect=floor(random()*5)::int,updated=clock_timestamp() where id=r.id;
    perform award(me,'dice');
   end if;
  end if;
  perform signal(x1) from unnest(r.guests) x1 order by x1;
  return jsonb_build_object('room',r.id);
 elsif action in ('finish','closePlan','stepDone') then
   if action<>'finish' then
    if not exists(select 1 from plans where id=obj and project=pid and closed is null) then raise exception 'Công trình đã đóng hoặc bị xóa';end if;
    if jsonb_typeof(p->'entries') is distinct from 'object' or p->'entries'='{}'::jsonb
      or exists(select 1 from jsonb_object_keys(p->'entries') e where not exists(select 1 from links where plan=obj and id::text=e)) then raise exception 'Hoạt động đã thay đổi'; end if;
    if action='closePlan' and exists(select 1 from links where plan=obj and not (p->'entries' ? id::text)) then raise exception 'Lịch vừa thay đổi, hãy mở lại';end if;
   end if;
   reportdata:='[]';
   for rowdata in select value from jsonb_array_elements(case when action='finish' then jsonb_build_array(p)
    else (select coalesce(jsonb_agg((p->'entries'->id::text)||jsonb_build_object('step',id) order by pos),'[]') from links where plan=obj and (p->'entries' ? id::text)) end) loop
    sid:=null;orig:=null;src:=obj;
    if action<>'finish' then
     sid:=(rowdata->>'step')::uuid;orig:=obj;
     select * into step from links where plan=obj and id=sid;
     if not found then raise exception 'Mục đã bị xóa';end if;
     src:=coalesce(step.item,step.id);
     select coalesce(i.title,step.label),coalesce(l.kind,'other') into nm,k from links s left join items i on i.id=s.item left join lists l on l.id=i.list where s.id=sid;
     if exists(select 1 from memories where step_id=sid and project=pid) then
      select title into nm from memories where step_id=sid and project=pid;
      reportdata:=reportdata||jsonb_build_array(jsonb_build_object('title',nm,'status','done'));continue;
     end if;
     msg:=rowdata->>'status';
     if msg is null or msg not in ('done','skip','move') or (action='stepDone' and msg<>'done') then raise exception 'Kiểm tra trạng thái';end if;
     reportdata:=reportdata||jsonb_build_array(jsonb_build_object('title',nm,'status',msg));
     if msg='move' then
      target:=(rowdata->>'to')::uuid;
      if target=obj or not exists(select 1 from plans where id=target and project=pid and closed is null) then raise exception 'Chọn công trình khác';end if;
      insert into links(plan,item,label,pos) values(target,step.item,step.label,999) on conflict do nothing;
     end if;
     if msg<>'done' then continue;end if;
     occ:='step:'||sid::text;
    else
     select i.title,l.kind into nm,k from items i join lists l on i.list=l.id where l.project=pid and i.id=src;
     if not found then
      select title,'other' into nm,k from plans where project=pid and id=src and closed is null and not exists(select 1 from links where plan=src);
      if not found then raise exception 'Chọn hoạt động cụ thể';end if;
      orig:=src;
      update plans set closed=now(),report=jsonb_build_array(jsonb_build_object('title',nm,'status','done')) where id=src;
     end if;
     select id::text into latest from memories where project=pid and source=src order by created desc,id limit 1;
     if coalesce(latest,'')<>coalesce(p->>'previous','') then raise exception 'Hoạt động này vừa được ghi nhận. Kiểm tra Nhật ký.';end if;
     occ:=src::text||':'||coalesce(latest,'first');
    end if;
    select array_agg(distinct value::uuid order by value::uuid) into g from jsonb_array_elements_text(rowdata->'guests');
    if coalesce(cardinality(g),0)=0 or cardinality(g)<>(select count(*) from members where project=pid and person=any(g)) then raise exception 'Chọn người tham gia hợp lệ';end if;
    insert into memories(project,source,occurrence,title,kind,guests,author,note,plan_id,step_id,category,symbol)
    select pid,src,occ,nm,k,jsonb_agg(jsonb_build_object('id',id,'name',name)),me,left(rowdata->>'note',1500),orig,sid,
     (select l.title from lists l join items i on i.list=l.id where i.id=src),(select l.icon from lists l join items i on i.list=l.id where i.id=src) from users where id=any(g);
    select bool_or(birthday=to_char(now() at time zone zone,'MM-DD')),count(distinct (now() at time zone zone)::date)>1 into birth,split from users where id=any(g);
    foreach x in array g loop
   select now() at time zone zone into localtime_ from users where id=x;
    n:=bump(x,'total');cnt:=bump(x,k);
   perform bump(x,'town:'||case when exists(select 1 from items i join lists l on l.id=i.list where i.id=src and (l.icon='☕' or l.title~*'cà phê|cafe|coffee')) then 'coffee' else k end);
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
   end loop;
   if action='closePlan' then update plans set closed=now(),report=reportdata,auto_item=null where id=obj and project=pid;end if;
 else raise exception 'Thao tác không hợp lệ';end if;
 perform signal(person) from members where project=pid order by person;
 return jsonb_build_object('project',pid);
end $$;
revoke execute on function ma.snapshot(uuid,uuid) from public,anon,authenticated;
commit;
