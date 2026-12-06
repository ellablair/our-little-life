# Ours editor sign-in

The website stays at https://ellablair.github.io/our-little-life/. Decap CMS runs at `/our-little-life/admin/`; this small Cloudflare Worker handles GitHub sign-in.

The Worker allows only GitHub account IDs `125933835` (JunBlairGeng) and `362587048` (elladabai), and verifies writing permission for `ellablair/our-little-life`. Usernames can change without granting another account access. Sign-in uses signed, expiring, HttpOnly cookies, OAuth state, and PKCE. Tokens are sent only to the editor's exact origin, never in a URL or log.

## Connect the service

1. Create a free Cloudflare account. In **Workers & Pages**, create a Worker named `ours-editor-auth`. Paste `worker.mjs` into its code editor and deploy, or deploy this directory with Wrangler. Note its `https://ours-editor-auth.YOUR-SUBDOMAIN.workers.dev` URL.
2. Register a GitHub OAuth app at https://github.com/settings/applications/new:
   - Application name: **Ours website editor**
   - Homepage URL: **https://ellablair.github.io/our-little-life/**
   - Authorization callback URL: the Worker's URL followed by **/callback**
3. In the Worker's **Settings → Variables and Secrets**, add **GITHUB_CLIENT_ID** and **GITHUB_CLIENT_SECRET** as secrets, then deploy. Enter credentials directly there; never commit them or send them in chat.
4. Set `auth_url` in `_data/editor.yml` to the Worker's HTTPS origin. The value is public and contains no credentials. Publish the website change.
5. Open the website editor and sign in with GitHub. The OAuth app requests `public_repo`: GitHub defines that scope across public repositories the user can write to. This editor targets only `ellablair/our-little-life`. If the organization restricts OAuth apps, approve this app for `ellablair`.

Creating the accounts and approving GitHub access must be done by the account owner. Never enable paid Cloudflare features for this service without agreeing to their charges.

`/health` returns whether the two secrets are configured. It never returns their values. Sign-in fails closed while they are missing.

GitHub can temporarily return HTTP 429 while exchanging a sign-in code. The Worker respects `Retry-After` and rate-limit reset headers: it retries once only when GitHub allows another attempt within three seconds. Longer or repeated limits stop the exchange and explain how long to wait. The account allowlist, repository permission check, state cookie, and PKCE checks still apply to every sign-in.

## Couple comments

The same service handles `POST /comments`, with `action` omitted (create), `update`, or `delete`. Every submission checks the caller's GitHub account ID and repository writing permission. Updates and deletions also require ownership of the stored comment and a matching `revision` (`updated_at` or the original `created_at`); GitHub's file SHA prevents concurrent changes overwriting each other. Each comment is one file under `_data/comments/<thread-id>/` on `main`. Thread IDs preserve simple filenames and hash other filenames with SHA-256, keeping Chinese post names compatible with Jekyll data keys. Author identity, original post ID and timestamps are set by the service. Public readers see the comments after GitHub Pages rebuilds. No extra GitHub app, database, or secret is required.

The endpoint accepts only requests from `https://ellablair.github.io`, with a GitHub bearer token, a published post filename ID, a timestamp-prefixed UUID, and up to 4,000 characters of plain text. Retrying a saved comment is idempotent, and concurrent comments use separate files. For legacy Workers, a comment token is kept in sessionStorage only, expiring in the UI after eight hours. The new Worker issues an AES-GCM encrypted comment-only credential with server-enforced expiry (eight hours normally, 30 days with Remember me). The encrypted credential is stored in localStorage only with that option selected, never the raw GitHub token. Restore checks GitHub identity and repository permission via /comment-session. Sign out clears this browser's saved credential; it does not revoke all GitHub app sessions. As with any bearer session, a stolen credential can be reused before expiry; use only on trusted devices. Revoking GitHub app access invalidates subsequent authorized operations. Deploy the updated Worker to enable 30-day sessions; /health advertises comment_sessions when supported.

## Check access enforcement

From the repository root:

```sh
node --test tests/*.test.mjs
```

## Writing and photographs

The editor provides journal posts, photo moments, and homepage text. New drafts use Decap's editorial branches; publishing merges them into `main` and triggers GitHub Pages. GitHub itself enforces every save using the signed-in user's permissions.

This repository is public. Draft branches and uploaded photographs are readable through GitHub before publication. Photos up to 10 MB can be uploaded; supported formats are resized to at most 2400 pixels wide and have metadata removed before saving.

The browser keeps the editor's GitHub token as part of Decap's normal sign-in. Use **Log out** on shared devices. Removing an account's repository access stops it saving; revoke the app under GitHub **Settings → Applications** to invalidate its token.

### Notes on collection and project pages

The shared Notes component also supports `section-journal`, `section-workshop` and `project-<filename>` threads. The Worker verifies the corresponding published archive or project file on main, and retains the existing account, repository, ownership and revision checks. Existing story threads and comments are unchanged. Deploy the updated `editor-auth/worker.mjs` to the existing Cloudflare Worker (preserving its encrypted secrets). The public `/health` endpoint advertises `extended_comments: true` after deployment; the new pages keep sign-in disabled until that capability is present. No new credentials are required.
