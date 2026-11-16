# Auth setup (staging and production)

Every portal account is added by an admin in the app (`/admin/users`). Nobody
signs up: public signup is off in both modes below, and `/auth/signup` is only
the "complete your account" step for someone who is already signed in.

Staff (admin, developer) always sign in with a password. How **clients** sign
in is one switch, `public.auth_settings.client_sign_in_mode`:

| Mode | Clients sign in with | Needs SMTP | Default |
|------|----------------------|------------|---------|
| `password` | a password. The admin sets a temporary one; the client chooses their own on first sign-in. | no | yes (MVP) |
| `email_link` | an email link only: an invite when the admin adds them, then magic links. A client password is refused. | yes | |

The Supabase access token hook (`public.reject_client_password_sign_in`) and
the app read the same row, so they always agree. The app caches the value for
up to 30 seconds per server instance (`frontend/src/lib/auth/clientSignInModeStore.ts`);
the hook reads it on every token. Both modes refuse a token to a user with no
profile row.

## Password mode (current)

- **Add a user**: `/admin/users` > Create user. Every role gets a temporary
  password (at least 12 characters, upper, lower, digit, symbol). No email is
  sent: share it with them yourself, out of band.
- **First sign-in**: they sign in at `/auth/login` (one password form for
  everyone) and land on `/auth/signup`, which asks for their details and a new
  password (twice). Every other page sends them back there until it is done.
  The new password must differ from the temporary one. `profiles.must_change_password`
  tracks this.
- **Forgotten password**: there is no email reset. An admin uses **Reset
  password** on the user's row: it sets a new temporary password, forces the
  change again and is written to the audit log. Admins only.
- Role and active status changes in `/admin/users` apply on the user's next
  request (the app reads `profiles` on every request).

### Hosted setup for password mode

Dashboard of each project (staging, then production):

1. **Turn off public signups**: Authentication > Sign In / Providers > User
   Signups > **Allow new users to sign up**: off. Leave the **Email** provider
   enabled: it carries email+password sign-in (and later magic links and
   invites); turning it off stops all of them. Admin create, invite and
   password reset use the service-role admin API and keep working.
2. **Apply the migrations** (`supabase db push`), including
   `20261116120000_reject_sign_in_without_profile.sql` and
   `20261116130000_client_sign_in_mode.sql`. The second creates
   `auth_settings` with `client_sign_in_mode = 'password'`.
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
links. Every email link lands on **`<SITE_URL>/auth/confirm`** with a hashed
token:

```
<SITE_URL>/auth/confirm?token_hash=<hash>&type=invite      (admin adds a client)
<SITE_URL>/auth/confirm?token_hash=<hash>&type=magiclink   (client asks for a sign-in link)
```

`/auth/confirm` (`frontend/src/pages/auth/confirm.ts`) verifies the token on
the server with `verifyOtp`, writes the session cookies and sends the user
home: an incomplete client to `/auth/signup`, a complete client to `/forms`,
staff to `/admin/users`. A bad, expired or reused link, an account with no
profile, or a deactivated account goes to `/auth/login` with a notice and no
session. Because the server verifies the token, the link works in any browser,
not only the one that asked for it.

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
   | Magic link | `Your QP Build Sheet Portal sign-in link` | `supabase/templates/magic_link.html` |

   The link in each must read `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=...`,
   not `{{ .ConfirmationURL }}`. The other templates are not sent by the app.
3. **Redirect URLs**: Authentication > URL Configuration > Redirect URLs:
   exactly `<Site URL>/auth/confirm`. Remove wildcard entries.
4. **Clear client passwords** (irreversible, clients only, staff untouched):

   ```
   SUPABASE_URL=<project URL> SERVICE_ROLE_KEY=<service role key> bun run scripts/clear-client-passwords.ts
   # check the list it prints, then:
   SUPABASE_URL=<project URL> SERVICE_ROLE_KEY=<service role key> bun run scripts/clear-client-passwords.ts --confirm
   ```

   Each client gets an unknown random password and `must_change_password = false`.
5. **Flip the setting** (SQL editor):

   ```sql
   UPDATE public.auth_settings SET client_sign_in_mode = 'email_link';
   ```

   The hook applies it at once; the app within 30 seconds.
6. **Verify the hook** is enabled (step 3 of the password-mode setup).
7. **Check**: create a test client in `/admin/users`. The invite email
   arrives; its link starts with `<Site URL>/auth/confirm?token_hash=` and has
   `type=invite`. Open it in a private window: "Complete your account".
   Open it again: sign in with "This sign-in link is invalid, expired or
   already used". A client password sign-in is refused.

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
