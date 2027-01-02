# Resolute — Vercel launch checklist

## Before merging

- Use Node.js 24.x locally. Run `npm ci`, `npm test`, `npm run typecheck`,
  `npm run lint`, `npm audit` and `npm run build`.
- Ensure all SQL migration versions in the repository match the hosted
  Supabase project. The existing Resolute project already has these migrations.
  Never re-run them blindly or run the archived SQLite seed.
- Test with two different real accounts in separate browser profiles. Create a
  goal, check in, save multiple notes, navigate Home and back, verify dates and
  times, and reload. Create/join a circle. Verify private goals and journals
  are inaccessible to other accounts; progress-only sharing does not expose
  notes. Confirm a member can leave but cannot delete the circle; verify only
  the creator can delete it and that personal goals survive circle deletion.
  Verify the provisioned administrator can open /admin, ordinary accounts cannot, and a fixture suspension/restore works without deleting data. Submit one feedback item, confirm the admin inbox and status updates, and verify the ordinary account cannot access the inbox. See [administration](ADMIN.md).
- Cancel and confirm sign-out. Verify signed-out access to protected routes
  redirects to login.

## Deploy to Vercel

1. Import the GitHub repository into Vercel. Use the Next.js framework preset,
   repository root, and Node.js 24.x. Use the default install/build commands
   (lockfile-based install and `npm run build`). Deploy the reviewed branch
   as a protected preview where available before promoting or merging it for production. Vercel project creation can trigger a first production deployment, so check the intended branch and deployment protection before starting.
2. Set these environment variables for the intended environment(s):
   - `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL.
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Supabase publishable key.
   Never use the service-role key or secret key in a NEXT_PUBLIC variable.
   The local `.env.local` is not uploaded automatically. Use a separate
   Supabase test project for previews if they might involve destructive tests.
3. After receiving the actual HTTPS production domain, in Supabase
   Authentication → URL Configuration, set Site URL to that domain and add
   its exact `https://<production-domain>/auth/callback` to Redirect URLs.
   Retain `http://localhost:3000/auth/callback` for local development.
   For an authorized preview, add only the specific preview callback URL;
   avoid broad wildcard redirects.
4. The Google OAuth provider's authorized redirect URI remains the Supabase
   callback URL shown in the provider's dashboard (not the Vercel app callback).
   Test Google authentication on the deployed URL.
5. Configure custom SMTP for public magic-link sign-in. Supabase's built-in
   sender has recipient and rate limits and is not intended for production.
   Verify sender/domain and test delivery to a non-project-team address.
   Do not announce public email sign-in until this succeeds.
6. Run the real two-account smoke test on the deployed URL; verify mobile
   layout and accessibility. Confirm logs contain no repeated auth/API errors.

## Security and limitations

- The production app uses Supabase Auth, least-privilege grants and RLS.
  Neither the service-role key nor the local diagnostic connection page is
  needed for deployment. Authenticated data responses use no-store.
- The launch audit identified outdated framework dependencies; Next.js 16.5.3,
  React 19.3.1, and the active lockfile replace the vulnerable Next.js 14 stack.
  The SQLite prototype is archived separately. Keep dependencies patched;
  the audit is point-in-time, not a guarantee against all vulnerabilities.
- The app includes baseline browser security headers, not a strict script CSP.
  Existing imperative animation/hydration diagnostics and image optimization
  warnings remain visible in lint; React Compiler is not enabled.
- Supabase's leaked-password-protection advisor is relevant if password-based
  login is introduced. Currently the app uses Google OAuth and passwordless
  links. Never disable authentication or RLS to fix a deployment.
- In-app reminders are delivered by Supabase Cron. Email reminder and web-push
  preferences are stored but external reminder delivery is not implemented.
  Authentication SMTP does not implement reminder emails.
- Do not claim public readiness until production auth, SMTP and real-account
  checks are complete.
