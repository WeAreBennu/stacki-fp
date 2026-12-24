# Auth setup (staging and production)

Every portal account is added by an admin in the app (`/admin/users`). Nobody
signs up: public signup is off in both modes below, and `/auth/signup` is only
the "complete your account" step for someone who is already signed in.

Only **admins** manage users (create, edit details and sign-in email, change
role, deactivate, reactivate, delete, reset passwords). Developers keep the form builder, modules and the rest of
`/admin`, but not `/admin/users`.

Staff (admin, developer) always sign in with a password. How **clients** sign
in is one switch, `public.auth_settings.client_sign_in_mode`:

| Mode | Clients sign in with | Needs SMTP | Default |
|------|----------------------|------------|---------|
| `password` | a password. The admin sets a temporary one; the client chooses their own on first sign-in. | no | yes (MVP) |
| `email_link` | an email link only: an invite when the admin adds them, then magic links. A client password is refused. | yes | |

The Supabase access token hook (`public.reject_client_password_sign_in`) and
the app read the same row, so they agree. The hook reads it on every token.
The app caches it for up to **30 seconds** per server instance
(`frontend/src/lib/auth/clientSignInModeStore.ts`): for that long after a
switch, the login page can still show the old layout and the app can still
judge a session by the old mode (the hook already applies the new one).

In both modes the hook issues no token to a user with no profile row or a
deactivated profile (`is_active = false`), on sign-in or refresh.

## Password mode (current)

- **Add a user**: `/admin/users` > Create user. Every role gets a temporary
  password (at least 12 characters, upper, lower, digit, symbol). No email is
  sent: share it with them yourself, out of band.
- **First sign-in**: they sign in at `/auth/login` (one password form for
  everyone) and land on `/auth/signup`, which asks for their details and a new
  password (twice). Every other page sends them back there until it is done.
  The new password must differ from the temporary one (if that cannot be
  checked, for example during an outage, the form asks them to try again).
  `profiles.must_change_password` tracks this. Choosing the new password signs out every
  other session of that user and keeps the one they are using.
- **Change password**: anyone who signs in with a password changes it on
  My account (`/account`, "Password"): current password, new password,
  confirm. The current one is checked on the server first (a sign-in with a
  throwaway client), the new one follows the same strength rules, other
  sessions are signed out, and the change is written to the audit log.
  Clients in `email_link` mode see no password section.
- **Forgotten password**: "Forgot your password?" on the sign-in page
  (`/auth/forgot-password`) emails a reset link to anyone who signs in with a
  password. The answer is the same whether or not the address has an
  account, and a client in `email_link` mode gets no email. The link lands on
  `/auth/confirm` (`type=recovery`), which signs them in, sets
  `must_change_password` (audited) and holds them on `/auth/signup` until they
  choose a new one. **This needs working email**: custom SMTP and the reset
  template (see "Switch to email_link", steps 1 to 3); the built-in mailer is
  rate limited and for testing only. Until then, an admin uses **Reset
  password** on the user's row: it sets a new temporary password, forces the
  change again and is written to the audit log. Admins only.
- Role and active status changes in `/admin/users` apply on the user's next
  request (the app reads `profiles` on every request).
- **Edit** on a user's row corrects their first and last name, job title,
  company and sign-in email. A new email is confirmed in a second step: it is
  set on the sign-in (`auth.users`, through the admin API, already confirmed)
  first and then on `profiles.email`; if the profile write fails the sign-in
  email is put back, so the two never disagree. An email another account uses
  is refused. The user signs in with the new address straight away; the old
  one stops working. Every edit, role change, deactivation and reactivation
  is written to the audit log with the old and new values.
- Admins cannot change their own role or active status (the API answers
  403), nor delete or deactivate themselves; their own details stay editable.
- **Reset password** also signs the user out everywhere (all their refresh
  tokens are revoked by `public.revoke_user_sessions`), so whoever had the old
  password is cut off. Access tokens already issued stay valid until they
  expire (the JWT expiry, 1 hour by default).
- **The forced change is enforced on pages only.** Until the user chooses a
  new password, every page sends them to `/auth/signup`, but the API (and
  Supabase REST with their token) still answers them as usual. That is
  accepted: the account was created or reset by an admin, and the user is
  the account holder.

### Hosted setup for password mode

Dashboard of each project (staging, then production):

1. **Turn off public signups**: Authentication > Sign In / Providers > User
   Signups > **Allow new users to sign up**: off. Leave the **Email** provider
   enabled: it carries email+password sign-in (and later magic links and
   invites); turning it off stops all of them. Admin create, invite and
   password reset use the service-role admin API and keep working.
2. **Apply the migrations** (`supabase db push`), up to and including
   `20261116180000_auth_settings_grants.sql`. Among them:
   `20261116130000_client_sign_in_mode.sql` creates `auth_settings` with
   `client_sign_in_mode = 'password'`; `20261116150000_revoke_user_sessions.sql`
   adds the function Reset password uses; `20261116160000` makes profile
   writes admin-only; `20261116170000` makes the hook refuse deactivated users.
3. **Enable the hook**: Authentication > Hooks > **Customize Access Token
   (JWT) Claims hook**: enable, type **Postgres**, schema `public`, function
   `reject_client_password_sign_in`. If it is already enabled (PR #186),
   check it points at that function.
4. **Site URL**: Authentication > URL Configuration > Site URL: the portal's
   canonical URL, e.g. `https://portal.example.com`, no trailing slash. Set
   the app's `PUBLIC_SITE_URL` to the same value. Add the Redirect URL
   `<Site URL>/auth/confirm` now too (see below), so the switch later is only
   the steps under "Switch to email_link".

Check: `curl -X POST <SUPABASE_URL>/auth/v1/signup -H "apikey: <anon key>" -H "Content-Type: application/json" -d '{"email":"x@example.com","password":"Str0ng!Pass#123"}'`
answers `signup_disabled`.

## Email-link mode (later, once SMTP is live)

Clients get an invite email when an admin adds them, and sign in with magic
links. Every email link points at **`<SITE_URL>/auth/confirm`** with a hashed
token:

```
<SITE_URL>/auth/confirm?token_hash=<hash>&type=invite      (admin adds a client)
<SITE_URL>/auth/confirm?token_hash=<hash>&type=magiclink   (client asks for a sign-in link)
```

Opening the link (`GET /auth/confirm`, `frontend/src/pages/auth/confirm.astro`)
only shows **Continue signing in**: it verifies nothing and sets no cookie,
so an email scanner that fetches the link does not use up the one-time
token. The button POSTs the token back; that POST is accepted only from the
portal itself (`Sec-Fetch-Site: same-origin` or a matching `Origin`), so
another site cannot sign a visitor into someone else's account. The POST
verifies the token on the server with `verifyOtp`, writes the session cookies
and sends the user home: an incomplete client to `/auth/signup`, a complete
client to `/forms`, admins to `/admin/users`, developers to `/admin`. A bad,
expired or reused link, an account with no profile, or a deactivated account
goes to `/auth/login` with a notice and no session. Because the server
verifies the token, the link works in any browser, not only the one that
asked for it.

The magic-link form gives the same answer ("If that email has an account, a
link is on its way.") for every outcome except a network or server error, so
it never shows whether an address has an account.

The login page shows the email link first and a "Password (QP staff)" tab.
Admins can still reset **staff** passwords; Reset password is hidden for
clients, who have none.

### Switch to email_link

Do these in order, per project:

1. **SMTP**: Authentication > Emails > SMTP Settings: set up the sender
   (custom SMTP; the built-in one is rate limited and for testing only). Send
   yourself a magic link from the dashboard to check it.
2. **Templates**: Authentication > Emails > Templates. Set the subject and
   paste the file's contents as the body (Source view):

   | Template | Subject | Body |
   |----------|---------|------|
   | Invite user | `You have a QP Build Sheet Portal account` | `supabase/templates/invite.html` |
   | Magic link | `{{ if gt (len .RedirectTo) (len (printf "%s/auth/confirm" .SiteURL)) }}New build sheet submitted{{ else }}Your QP Build Sheet Portal sign-in link{{ end }}` | `supabase/templates/magic_link.html` |
   | Reset password | `Reset your QP Build Sheet Portal password` | `supabase/templates/recovery.html` |

   The link in each must read `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=...`,
   not `{{ .ConfirmationURL }}`. The other templates are not sent by the app.
3. **Redirect URLs**: Authentication > URL Configuration > Redirect URLs:
   exactly `<Site URL>/auth/confirm`. Remove wildcard entries.
4. **Flip the setting** (SQL editor):

   ```sql
   UPDATE public.auth_settings SET client_sign_in_mode = 'email_link';
   ```

   The hook applies it at once; the app within 30 seconds.
5. **Clear client passwords** (irreversible, clients only, staff untouched).
   The script refuses unless the mode is already `email_link` (step 4);
   `--force` overrides that, which is rarely right. It pages through every
   client.

   ```
   SUPABASE_URL=<project URL> SERVICE_ROLE_KEY=<service role key> bun run scripts/clear-client-passwords.ts
   # check the list it prints, then:
   SUPABASE_URL=<project URL> SERVICE_ROLE_KEY=<service role key> bun run scripts/clear-client-passwords.ts --confirm
   ```

   Each client gets an unknown random password and `must_change_password = false`.
6. **Cut off client password sessions already issued.** The hook refuses
   their next refresh, but an access token issued before the switch keeps
   working against REST and Storage until it expires (the JWT expiry,
   1 hour by default; Authentication > Sessions / JWT settings). Either lower
   the JWT expiry for the switch, or sign everyone out, e.g. in the SQL
   editor: `DELETE FROM auth.sessions WHERE user_id IN (SELECT id FROM public.profiles WHERE role = 'client');`
   and wait out the JWT expiry before announcing the change.
7. **Verify the hook** is enabled (step 3 of the password-mode setup).
8. **Check**: create a test client in `/admin/users`. The invite email
   arrives; its link starts with `<Site URL>/auth/confirm?token_hash=` and has
   `type=invite`. Open it in a private window: "Continue signing in", then
   "Complete your account". Open it again and continue: sign in with "This
   sign-in link is invalid, expired or already used". A client password
   sign-in is refused.

### Switch back to password

```sql
UPDATE public.auth_settings SET client_sign_in_mode = 'password';
```

Clients then need a password: an admin sets a temporary one with Reset
password on each client's row.

## Local stack

`docker-compose.yml` does all of this locally: `GOTRUE_DISABLE_SIGNUP=true`,
the redirect allow-list `http://localhost:4321/auth/confirm`, the hook, and
the templates, which a small `mail-templates` service (`nginx:1.27-alpine`,
mounting `supabase/templates`) serves to GoTrue, because
`GOTRUE_MAILER_TEMPLATES_*` only accept URLs. Emails land in MailHog
(http://localhost:8025).

After pulling these changes, recreate the stack: the database init scripts
only run on a fresh volume, and GoTrue needs the new env.

Check your own `.env` too: one copied from an older `.env.example` may still
say `DISABLE_SIGNUP=false`, which **turns public signups back on** locally
(the variable wins over the compose default). Set it to `true` or delete the
line.

```
docker compose down -v && docker compose up -d
bun run scripts/seed-qa-users.ts
```

Switch modes locally with the same `UPDATE` through Studio (http://localhost:3000)
or `psql postgres://postgres:postgres@localhost:5432/postgres`.

The Supabase CLI config (`supabase/config.toml`) matches: `[auth] enable_signup = false`,
the redirect allow-list and `[auth.email.template.*]`. Its `[auth.email] enable_signup`
stays `true`: despite the name, the CLI maps it to `GOTRUE_EXTERNAL_EMAIL_ENABLED`,
the whole email provider.
