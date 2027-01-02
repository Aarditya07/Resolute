begin;
insert into auth.users(id,raw_user_meta_data) values
 ('aa111111-1111-4111-8111-111111111111','{}'),
 ('bb222222-2222-4222-8222-222222222222','{}'),
 ('cc333333-3333-4333-8333-333333333333','{}');
set local role authenticated;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$
declare cid uuid; gid uuid;
begin
 insert into public.circles(name) values('Challenge test') returning id into cid;
 gid := public.create_resolution('Books','Learning','daily',10,'books','2027-01-01','2027-12-31',null,cid,'progress');
 perform public.set_checkin(gid,'2027-01-01',5);
 perform set_config('test.cid',cid::text,true);
 perform set_config('test.gid',gid::text,true);
 perform set_config('test.invite',(select invite_code from public.circles where id=cid),true);
end $$;
select set_config('request.jwt.claim.sub','cc333333-3333-4333-8333-333333333333',true);
do $$ begin
 begin
  perform public.join_shared_resolution(current_setting('test.cid')::uuid,current_setting('test.gid')::uuid);
  raise exception 'Outsider joined challenge';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
select public.join_circle(current_setting('test.invite'));
do $$
declare gid uuid; cid uuid:=current_setting('test.cid')::uuid; source_id uuid:=current_setting('test.gid')::uuid;
begin
 gid:=public.join_shared_resolution(cid,source_id);
 if gid=source_id then raise exception 'Participant reused another user goal'; end if;
 if gid<>public.join_shared_resolution(cid,source_id) then raise exception 'Repeat join created duplicate'; end if;
 if (select count(*) from public.circle_goals where circle_id=cid and challenge_id=source_id)<>2 then raise exception 'Challenge participants not linked'; end if;
 perform public.set_checkin(gid,'2027-01-01',2);
 if (select value from public.checkins where goal_id=source_id)<>5 or (select value from public.checkins where goal_id=gid)<>2 then raise exception 'Progress was not separate'; end if;
end $$;
rollback;
