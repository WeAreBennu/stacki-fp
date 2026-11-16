# Auth email setup (staging and production)

Every portal account is added by an admin in the app (`/admin/users`). Nobody
signs up. Clients sign in with an email link; staff (admin, developer) use a
password.

The app expects every email link to land on **`<SITE_URL>/auth/confirm`** with
a hashed token:

```
<SITE_URL>/auth/confirm?token_hash=<hash>&type=invite      (admin invites a client)
<SITE_URL>/auth/confirm?token_hash=<hash>&type=magiclink   (client asks for a sign-in link)
```

`/auth/confirm` (`frontend/src/pages/auth/confirm.ts`) verifies the token on
the server with `verifyOtp`, writes the session cookies and sends the user home:
an incomplete client to `/auth/signup` (complete your account), a complete
client to `/forms`, staff to `/admin/users`. A bad, expired or reused link,
an account with no profile, or a deactivated account goes to `/auth/login`
with a notice and no session. Because the server verifies the token, the link
works in any browser, not only the one that asked for it.

Do these steps once per hosted project (staging, then production), in the
Supabase dashboard of that project.

## 1. Turn off public signups

Authentication > Sign In / Providers > User Signups:

- **Allow new users to sign up**: off.
- Leave the **Email** provider itself enabled. It carries sign-in, magic links
  and invites; turning it off would stop all of them.

Admin invites and admin-created users keep working with signups off (they use
the service-role admin API).

## 2. Site URL and Redirect URLs

Authentication > URL Configuration:

- **Site URL**: the portal's canonical URL, e.g. `https://portal.example.com`
  (staging: the staging URL). No trailing slash. The email templates build
  their links from it (`{{ .SiteURL }}`).
- **Redirect URLs**: exactly one entry, `<Site URL>/auth/confirm`, e.g.
  `https://portal.example.com/auth/confirm`. Remove wildcard entries.

Set the app's `PUBLIC_SITE_URL` to the same Site URL (Cloudflare Pages/Worker
environment variables). The app sends `<PUBLIC_SITE_URL>/auth/confirm` as
`redirectTo`.

## 3. Email templates

Authentication > Emails > Templates. For each template below, set the subject
and paste the file's contents as the body (Source view):

| Template   | Subject                                    | Body                               |
|------------|--------------------------------------------|------------------------------------|
| Invite user | `You have a QP Build Sheet Portal account` | `supabase/templates/invite.html`   |
| Magic link | `Your QP Build Sheet Portal sign-in link`  | `supabase/templates/magic_link.html` |

Check that the link in each template reads
`{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=...` and not
`{{ .ConfirmationURL }}`. The other templates (confirm signup, reset password,
change email) are not sent by the app.

Also set up custom SMTP (Authentication > Emails > SMTP Settings): the built-in
sender is rate limited and only for testing.

## 4. Custom Access Token hook

The hook exists from PR #186 (`public.reject_client_password_sign_in`,
migrations `20261112130000_...` and `20261116120000_reject_sign_in_without_profile.sql`).
After the migrations are applied:

Authentication > Hooks > **Customize Access Token (JWT) Claims hook**:

- Enable it.
- Hook type: **Postgres**, schema `public`, function
  `reject_client_password_sign_in`.

It refuses a token to a user with no profile row, and to a client whose
sign-in was not an email link.

## 5. Check it

1. As an admin, create a client in `/admin/users`. The invite email arrives;
   its link starts with `<Site URL>/auth/confirm?token_hash=` and has
   `type=invite`.
2. Open the link in a private window: you land on "Complete your account".
3. Open the same link again: you land on sign in with "This sign-in link is
   invalid, expired or already used".
4. `curl -X POST <SUPABASE_URL>/auth/v1/signup -H "apikey: <anon key>" -H "Content-Type: application/json" -d '{"email":"x@example.com","password":"Str0ng!Pass#123"}'`
   answers `signup_disabled`.

## Local stack

`docker-compose.yml` already does all of this: `GOTRUE_DISABLE_SIGNUP=true`,
the allow-list `http://localhost:4321/auth/confirm`, the hook, and the
templates, which a small `mail-templates` (nginx) service serves to GoTrue
(`GOTRUE_MAILER_TEMPLATES_*` only accept URLs). After pulling these changes,
recreate the stack so GoTrue picks up the env and the new migration
(the database init scripts only run on a fresh volume):

```
docker compose down -v && docker compose up -d
bun scripts/seed-qa-users.ts
```

The Supabase CLI config (`supabase/config.toml`) matches: `[auth] enable_signup = false`,
the redirect allow-list and `[auth.email.template.*]`. Its `[auth.email] enable_signup`
stays `true`: despite the name it switches the whole email provider.
