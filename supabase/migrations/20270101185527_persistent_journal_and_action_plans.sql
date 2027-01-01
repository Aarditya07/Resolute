-- Preserve every existing journal record and allow multiple independent notes per day.
-- Replacing the old (goal_id,date) primary key changes only the constraint, not the stored notes.
alter table public.journal_entries add column id uuid not null default gen_random_uuid();
alter table public.journal_entries drop constraint journal_entries_pkey;
alter table public.journal_entries add primary key(id);
create index journal_goal_created_idx on public.journal_entries(goal_id,created_at desc,id);
create index journal_user_created_idx on public.journal_entries(user_id,created_at desc,id);

-- Retain compatibility with previously deployed clients while preventing daily overwrites.
create or replace function public.save_journal(p_goal uuid,p_date date,p_note text) returns void
language sql security invoker set search_path='' as $$
 insert into public.journal_entries(goal_id,date,note) values(p_goal,p_date,p_note)
$$;

-- Personal action plans remain private even when a goal's progress or journal is shared in a circle.
create table public.goal_plans (
 goal_id uuid primary key,
 user_id uuid not null default auth.uid(),
 why text not null default '' check(char_length(why)<=1000),
 first_step text not null default '' check(char_length(first_step)<=1000),
 obstacle text not null default '' check(char_length(obstacle)<=1000),
 backup_plan text not null default '' check(char_length(backup_plan)<=1000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 foreign key(goal_id,user_id) references public.goals(id,user_id) on delete cascade
);
create index goal_plans_goal_user_idx on public.goal_plans(goal_id,user_id);
create index goal_plans_user_idx on public.goal_plans(user_id);
alter table public.goal_plans enable row level security;
revoke all on public.goal_plans from public,anon,authenticated;
grant select,insert(goal_id,why,first_step,obstacle,backup_plan),update(why,first_step,obstacle,backup_plan) on public.goal_plans to authenticated;
create policy plans_select on public.goal_plans for select to authenticated using(user_id=(select auth.uid()));
create policy plans_insert on public.goal_plans for insert to authenticated with check(user_id=(select auth.uid()));
create policy plans_update on public.goal_plans for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create function resolute_private.touch_goal_plan() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 new.updated_at=now();
 return new;
end;
$$;
revoke all on function resolute_private.touch_goal_plan() from public,anon,authenticated;
create trigger goal_plan_updated before update on public.goal_plans for each row execute function resolute_private.touch_goal_plan();
create function public.save_goal_plan(p_goal uuid,p_why text,p_first_step text,p_obstacle text,p_backup_plan text) returns void
language sql security invoker set search_path='' as $$
 insert into public.goal_plans(goal_id,why,first_step,obstacle,backup_plan)
 values(p_goal,p_why,p_first_step,p_obstacle,p_backup_plan)
 on conflict(goal_id) do update set why=excluded.why,first_step=excluded.first_step,obstacle=excluded.obstacle,backup_plan=excluded.backup_plan
$$;
revoke all on function public.save_goal_plan(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.save_goal_plan(uuid,text,text,text,text) to authenticated;
