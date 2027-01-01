-- Scheduled in-app notifications. External push and email preferences remain stored separately.
alter table public.reminder_settings add column in_app boolean not null default true;
grant insert(in_app),update(in_app) on public.reminder_settings to authenticated;
create function public.save_reminder_settings(p_remind time,p_quiet_from time,p_quiet_to time,p_timezone text,p_push boolean,p_email boolean,p_weekly boolean,p_in_app boolean) returns void
language sql security invoker set search_path='' as $$
 insert into public.reminder_settings(remind_at,quiet_from,quiet_to,timezone,push,email,weekly,in_app)
 values(p_remind,p_quiet_from,p_quiet_to,p_timezone,p_push,p_email,p_weekly,p_in_app)
 on conflict(user_id) do update set remind_at=excluded.remind_at,quiet_from=excluded.quiet_from,quiet_to=excluded.quiet_to,timezone=excluded.timezone,push=excluded.push,email=excluded.email,weekly=excluded.weekly,in_app=excluded.in_app
$$;
revoke all on function public.save_reminder_settings(time,time,time,text,boolean,boolean,boolean,boolean) from public,anon,authenticated;
grant execute on function public.save_reminder_settings(time,time,time,text,boolean,boolean,boolean,boolean) to authenticated;

create table public.notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 goal_id uuid,
 kind text not null check(kind in ('goal_reminder','weekly_summary')),
 period_date date not null,
 message text not null,
 created_at timestamptz not null default now(),
 read_at timestamptz,
 foreign key(goal_id,user_id) references public.goals(id,user_id) on delete cascade,
 check ((kind='weekly_summary' and goal_id is null) or (kind='goal_reminder' and goal_id is not null)),
 unique nulls not distinct(user_id,goal_id,kind,period_date)
);
create index notifications_user_idx on public.notifications(user_id,created_at desc) where read_at is null;
create index notifications_goal_user_idx on public.notifications(goal_id,user_id);
alter table public.notifications enable row level security;
revoke all on public.notifications from public,anon,authenticated;
grant select,update(read_at) on public.notifications to authenticated;
create policy notifications_read on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy notifications_dismiss on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

-- The scheduler runs as the database owner. Clients cannot execute it.
create function resolute_private.generate_notifications(at_time timestamptz default now()) returns integer
language plpgsql security invoker set search_path='' as $$
declare reminders integer; summaries integer;
begin
 with preference as (
  select p.id as uid, at_time at time zone coalesce(s.timezone,'UTC') as local_now,
   coalesce(s.remind_at,'20:00'::time) as remind_at,
   coalesce(s.quiet_from,'22:00'::time) as quiet_from, coalesce(s.quiet_to,'07:00'::time) as quiet_to
  from public.profiles p left join public.reminder_settings s on s.user_id=p.id
  where coalesce(s.in_app,true)
 ), due as (
  select g.id,g.user_id,g.title, g.target,g.start_date,g.end_date,p.local_now::date as day,
   case when g.frequency='weekly' then date_trunc('week',p.local_now)::date else p.local_now::date end as period
  from public.goals g join preference p on p.uid=g.user_id
  where p.local_now::date between g.start_date and g.end_date
    and p.local_now::time >= coalesce(g.remind_at,p.remind_at)
    and not (case when p.quiet_from=p.quiet_to then false
      when p.quiet_from<p.quiet_to then p.local_now::time>=p.quiet_from and p.local_now::time<p.quiet_to
      else p.local_now::time>=p.quiet_from or p.local_now::time<p.quiet_to end)
 )
 insert into public.notifications(user_id,goal_id,kind,period_date,message)
 select d.user_id,d.id,'goal_reminder',d.period,'Time to check in on '||d.title||'.'
 from due d
 where not exists(select 1 from public.checkins c where c.goal_id=d.id and c.date between greatest(d.period,d.start_date) and d.day)
 and coalesce((select sum(c.value) from public.checkins c where c.goal_id=d.id and c.date between d.start_date and least(d.day,d.end_date)),0)<d.target
 on conflict(user_id,goal_id,kind,period_date) do nothing;
 get diagnostics reminders=row_count;

 with preference as (
  select p.id as uid, at_time at time zone coalesce(s.timezone,'UTC') as local_now,
   coalesce(s.remind_at,'20:00'::time) as remind_at,
   coalesce(s.quiet_from,'22:00'::time) as quiet_from, coalesce(s.quiet_to,'07:00'::time) as quiet_to
  from public.profiles p left join public.reminder_settings s on s.user_id=p.id
  where coalesce(s.in_app,true) and coalesce(s.weekly,true)
 )
 insert into public.notifications(user_id,kind,period_date,message)
 select p.uid,'weekly_summary',date_trunc('week',p.local_now)::date,
 'You logged '||(select count(*) from public.checkins c where c.user_id=p.uid and c.date between p.local_now::date-6 and p.local_now::date)||' check-ins this week. Keep going!'
 from preference p
 where extract(isodow from p.local_now)=7 and p.local_now::time>=p.remind_at
 and exists(select 1 from public.goals g where g.user_id=p.uid and g.start_date<=p.local_now::date and g.end_date>=p.local_now::date-6)
 and not (case when p.quiet_from=p.quiet_to then false
   when p.quiet_from<p.quiet_to then p.local_now::time>=p.quiet_from and p.local_now::time<p.quiet_to
   else p.local_now::time>=p.quiet_from or p.local_now::time<p.quiet_to end)
 on conflict(user_id,goal_id,kind,period_date) do nothing;
 get diagnostics summaries=row_count;
 return reminders+summaries;
end;
$$;
revoke all on function resolute_private.generate_notifications(timestamptz) from public,anon,authenticated;

-- pg_cron is available in hosted Supabase. In embedded test databases, exercise the function directly.
do $$ begin
 if exists(select 1 from pg_available_extensions where name='pg_cron') then
  create extension if not exists pg_cron with schema pg_catalog;
  perform cron.schedule('resolute-in-app-reminders','*/10 * * * *','select resolute_private.generate_notifications()');
 end if;
end $$;
