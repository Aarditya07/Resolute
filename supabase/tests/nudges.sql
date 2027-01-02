begin;
insert into auth.users(id,raw_user_meta_data) values
 ('aa111111-1111-4111-8111-111111111111','{}'),
 ('bb222222-2222-4222-8222-222222222222','{}'),
 ('cc333333-3333-4333-8333-333333333333','{}');
set local role authenticated;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$
declare cid uuid;
begin
 insert into public.circles(name) values('Nudges test') returning id into cid;
 perform set_config('test.cid',cid::text,true);
 perform set_config('test.invite',(select invite_code from public.circles where id=cid),true);
end $$;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
select public.join_circle(current_setting('test.invite'));
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$ begin
 if not public.send_nudge(current_setting('test.cid')::uuid,'bb222222-2222-4222-8222-222222222222') then raise exception 'Expected first nudge'; end if;
 if public.send_nudge(current_setting('test.cid')::uuid,'bb222222-2222-4222-8222-222222222222') then raise exception 'Duplicate nudge accepted'; end if;
 begin
  perform public.send_nudge(current_setting('test.cid')::uuid,'cc333333-3333-4333-8333-333333333333');
  raise exception 'Sent outside circle';
 exception when foreign_key_violation then null; end;
 update public.nudges set read_at=now();
 if found then raise exception 'Sender marked recipient nudge read'; end if;
end $$;
select set_config('request.jwt.claim.sub','cc333333-3333-4333-8333-333333333333',true);
do $$ begin if exists(select 1 from public.nudges) then raise exception 'Outsider read nudge'; end if; end $$;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
do $$ begin
 if (select count(*) from public.nudges)<>1 then raise exception 'Recipient cannot read nudge'; end if;
 update public.nudges set read_at=now();
 if not found then raise exception 'Recipient could not mark read'; end if;
end $$;
rollback;
