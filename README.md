# Lagos Library Club

Website for the Lagos Library Club: Home, About, Events and Contact.

Plain static HTML/CSS/JS, no build server needed. Open `index.html` in a browser, or host the folder on GitHub Pages, Netlify or any static host.

## Editing

All the words, events, posts, the reading list and the photo list live in `content/*.json`. The pages are
generated from them by `tools/site.mjs`, so the header and footer stay in sync:

```bash
node tools/build.mjs
```

Normally nobody edits these files by hand: the **admin site** does it.

## Admin site

`https://admin.lagoslibraryclub.com` (the `admin/` folder plus the functions in `api/`) lets an editor change
every page's text, events, posts, the reading list and photos, preview the result, and press **Publish changes**.
Publishing commits the new `content/*.json`, the regenerated `.html` pages and any uploaded photos to `main` in
one commit, and Vercel redeploys the public site from it (about a minute).

Sign-in is one shared password. On `lagoslibraryclub.com`, `/admin` redirects to the admin address.

### One-time setup (Vercel project lagos-library-club-lamide)

1. **Admin address.** Vercel → the project → Settings → Domains → add `admin.lagoslibraryclub.com`, then add the
   CNAME record Vercel shows at your DNS provider.
2. **GitHub token.** GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token.
   Repository access: only `lagos-library-club`. Permissions: **Contents: Read and write**. Pick a long expiry
   (and put a reminder in your calendar to renew it).
3. **Environment variables** (Vercel → Settings → Environment Variables, Production):
   - `ADMIN_PASSWORD`: the password you give the editor
   - `SESSION_SECRET`: any long random string (`openssl rand -hex 32`). Change it to sign everyone out.
   - `GITHUB_TOKEN`: the token from step 2
   - optional `GITHUB_REPO` (default `elithetechguy/lagos-library-club`), `GITHUB_BRANCH` (default `main`)
4. Redeploy once so the variables take effect.

To change the password, edit `ADMIN_PASSWORD` in Vercel and redeploy.

### Trying the admin on your computer

```bash
ADMIN_PASSWORD=pick-one node tools/admin-dev.mjs
```

Open http://127.0.0.1:47824/admin/ . This version saves straight into this folder instead of GitHub, so you can
review the changes with `git diff` before committing them.

## Colours

| Name | Hex | Used for |
|---|---|---|
| Cyan | `#00D9FF` | Reading circle events, logo |
| Sun | `#FCD757` | Footer band, cream panels, logo |
| Clay | `#BC5225` | Buttons and links, author evenings, logo |
| Leaf | `#1A936F` | Monthly meetings, logo |
| Gold | `#FFC800` | Book swaps, logo |

## Still to do before launch

- **Photos** are licensed stand-ins from Wikimedia Commons (credited in `credits.html`). Replace them with photos of your own meetings.
- **Event dates, book schedule, meeting times and "free to join"** are placeholders. Each one is marked `data-assumed` in the HTML.
- **Posts on Pages** in `content/posts.json` are examples. Replace them with the club's own writing.
- **Contact form** sends to `hello@lagoslibraryclub.example`. Swap in the club's real email or a form service.
