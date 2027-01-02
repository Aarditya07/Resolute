# Resolute administration

Sign in with the provisioned administrator account and open **My goals → Admin dashboard**, or visit `/admin`. The existing hosted project has exactly one provisioned admin, the verified account requested by the project owner. It is bound to the immutable Auth user ID, not a browser-editable email or metadata check. Other accounts cannot promote themselves.

## What administrators can do

- Read aggregate app metrics (registered/verified accounts, activity in the last seven days, resolution/check-in/circle totals, pending reports and suspensions). Active means signed in or checked in in the last seven days, excluding suspended users.
- See database connectivity (check timestamp) and the latest in-app reminder cron run status/time. This is not full hosting, email, uptime or infrastructure monitoring.
- Search a paginated directory by display name or exact account UUID; this intentionally excludes email addresses, Auth metadata, goal titles, notes and plans.
- Review snapshots of **circle comments explicitly reported by other members**. Dismiss reports, hide comments reversibly, restore hidden comments, and review recent moderation actions.
- Suspend and reinstate non-admin accounts with a required reason and confirmation. Suspension blocks normal Data API reads and writes at RLS, including sessions issued before suspension. The app redirects suspended users to a restriction notice. It does not delete any records, ban the identity at Supabase Auth, revoke existing JWTs, or remove previously shared content. Reinstatement restores normal app access. Do not use test moderation on real users.
- Existing journal, plan and circle ownership policies remain unchanged except for the restrictive account-access gate. Admin status never adds blanket access to users' private data; ordinary explicitly shared content still follows normal membership rules.

## Provisioning a fresh project

Apply migrations before deploying frontend changes. Installing the migration alone never grants anyone admin access. For a fresh Supabase project, sign in with the intended owner account and have the database owner use the SQL Editor to provision that account **only after verifying ownership and confirmed email**. Do not put service-role credentials or role assignment functionality in the frontend.

Example (substitute the verified address only in the owner-operated SQL editor):

```sql
do $$
declare account_id uuid;
begin
  select id into strict account_id from auth.users
  where lower(email)=lower('OWNER_VERIFIED_EMAIL')
    and email_confirmed_at is not null and not coalesce(is_anonymous,false)
  for update;
  if exists(select 1 from resolute_private.account_suspensions where user_id=account_id) then
    raise exception 'Cannot grant admin to suspended account';
  end if;
  insert into resolute_private.admin_accounts(user_id) values(account_id)
  on conflict(user_id) do nothing;
end $$;
```

No automatic promotions occur on new signups or email changes. Revocation is likewise performed by the database owner against the verified UUID (not by the app). Protect the administrator's identity provider account with MFA.

The five private moderation tables deliberately have RLS enabled, no direct browser grants and no permissive policies. Supabase's INFO diagnostic "RLS Enabled No Policy" is therefore expected for them. All access is through fixed-search-path functions with live authorization checks; only invoker wrappers are exposed through the Data API. The previous password-leak protection warning is separate.

Run `supabase/tests/admin_moderation.sql` as a transactional fixture regression on a local/test database. The hosted project was also verified with fixtures rolled back. Verify real sign-in with the administrator and a separate ordinary account before launch.

## Product feedback

Signed-in users can open **Give feedback** on My goals, choose a category and
affected page, optionally rate their experience, and send a message. The page
is a user-selected label, not a captured URL. The administrator opens
**User feedback** from the admin dashboard to see new submissions, rating
averages, sender names, timestamps, and filterable status updates. Rating
averages are per rated submission, not per distinct account. Status changes
record their last review time. No email or push notification is sent.

Feedback is private to the admin inbox; submissions do not expose journal or
goal data. The feedback table is also private with RLS and no direct client
grants or policies. Five submissions per signed-in account per hour are
allowed; retrying an already-received request does not create a duplicate.

Run `supabase/tests/user_feedback.sql` with the other rollback-only SQL tests.
