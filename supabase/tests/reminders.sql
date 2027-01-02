begin;
insert into auth.users(id,raw_user_meta_data) values
 ('aa111111-1111-4111-8111-111111111111','{}'),
 ('bb222222-2222-4222-8222-222222222222','{}');
set local role authenticated;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$
declare gid uuid;
begin
 perform public.save_reminder_settings('20:00','22:00','07:00','UTC',false,false,true,true);
 perform public.create_resolution('Due','Learning','daily',10,'books','2027-01-01','2027-12-31',null);
 gid:=public.create_resolution('Completed','Learning','daily',1,'book','2027-01-01','2027-12-31',null);
 perform public.set_checkin(gid,'2027-01-01',1);
end $$;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
select public.save_reminder_settings('20:00','22:00','07:00','UTC',false,false,true,false);
select public.create_resolution('Opted out','Learning','daily',10,'books','2027-01-01','2027-12-31',null);
reset role;
do $$ begin
 if resolute_private.generate_notifications('2027-01-01 19:50+00')<>0 then raise exception 'Reminder sent early'; end if;
 if resolute_private.generate_notifications('2027-01-01 20:05+00')<>1 then raise exception 'Expected one reminder'; end if;
 if resolute_private.generate_notifications('2027-01-01 20:10+00')<>0 then raise exception 'Duplicate reminders'; end if;
 if resolute_private.generate_notifications('2027-01-02 23:00+00')<>0 then raise exception 'Quiet hours ignored'; end if;
 if resolute_private.generate_notifications('2027-01-03 20:05+00')<>2 then raise exception 'Expected reminder and weekly summary'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
do $$ begin if exists(select 1 from public.notifications) then raise exception 'Notification leaked'; end if; end $$;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$ begin
 if (select count(*) from public.notifications)<>3 then raise exception 'Expected three private notifications'; end if;
 update public.notifications set read_at=now();
 if not found then raise exception 'Could not dismiss'; end if;
end $$;
rollback;
