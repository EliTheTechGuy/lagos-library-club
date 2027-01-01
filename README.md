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

### Members and sign-up emails

The Join form on the Contact page posts to `/api/join`. Each sign-up is kept in private storage (never in this
public repo) and listed under **Members** in the admin, where it can be removed, downloaded as a spreadsheet or
copied as a list of email addresses. Each sign-up also sends two emails through Resend: a note to the club email
(Club details & footer, replies go to the new member) and a welcome email to the new member (text editable on the
Members page, replies go to the club email). The same address signing up twice gets no second round of emails.

**Add people from a spreadsheet** (on the Members page) adds everyone in a CSV file at once, such as a Mailchimp
audience export. It reads the email, name (or first and last name) and sign-up date columns, skips anyone already
on the list or unsubscribed in the file, and emails nobody. Other columns (phone, address, birthday) are not kept.
Never commit such a file: it holds members' personal details and this repo is public.

**Storage: pick one.**

- **Supabase** (recommended). Vercel → the project → Storage (or Integrations) → Supabase → create a free
  database and connect it to this project. That sets `SUPABASE_URL` and the secret key for you. Then in Supabase →
  SQL editor run:

  ```sql
  create table public.members (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    name text not null,
    email text not null,
    book text,
    message text,
    unsubscribed boolean not null default false
  );
  create index members_email on public.members (lower(email));
  alter table public.members enable row level security; -- no policies: only the server's secret key can read it
  grant select, insert, update, delete on public.members to service_role; -- needed when automatic API grants are off
  ```

- **Upstash Redis**. Vercel → Storage → Upstash Redis (free) → connect to this project. It sets
  `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` / `_TOKEN`). Nothing else to do.

**Email (Resend).**

1. resend.com → Domains → add `lagoslibraryclub.com`, region of your choice. Add the DNS records it shows (DKIM
   TXT on `resend._domainkey`, plus MX and SPF TXT on the `send` subdomain) in Squarespace → Domains → DNS.
   They do not touch the domain's existing SPF or DMARC records. Wait for Resend to say **Verified**.
2. Resend → API Keys → create a key with **Sending access** for that domain.
3. Vercel → Settings → Environment Variables (Production):
   - `RESEND_API_KEY`: the key from step 2
   - `RESEND_FROM`: e.g. `Lagos Library Club <hello@lagoslibraryclub.com>`
4. In the admin, set **Club details & footer → Email the join form sends to** to the address that should get the
   sign-up notes, and publish. Then redeploy once so the new variables take effect.

**Email templates.** All club emails share one layout (`tools/email.mjs`): the site's colours, logo and fonts.
Under **Email templates** in the admin the editor changes the welcome email (subject, heading, text, photo, meeting
times box, button) and the line at the bottom of every email, with a live preview; Publish saves it.

**Emails to members.** Under **Send an email** in the admin, the editor writes an email (subject, text with
headings, links and lists, `{firstName}` for each person's first name), sends a test to the club email, then sends
it to every member. Each member gets their own copy with a "Stop getting these emails" link (`/api/unsubscribe`)
and a one-click unsubscribe header. The Members page shows who has stopped emails and can turn them back on.

**Daily batches.** Resend's free plan sends at most 100 emails a day (3,000 a month), so newsletters go out
90 a day (`NEWSLETTER_DAILY_LIMIT`, leaving room for welcome emails). Send saves the newsletter and sends the
first 90; a daily job (`crons` in `vercel.json`, about 14:00 UTC) sends the next 90 until everyone has it. Each
person is recorded when sent to, so nobody gets it twice, and anyone who stops emails midway is skipped. The
Send page shows progress and has a "Send today's batch now" button. One-time setup:

1. Supabase → SQL Editor, run:

   ```sql
   create table public.newsletters (
     id uuid primary key default gen_random_uuid(),
     created_at timestamptz not null default now(),
     subject text not null,
     title text,
     photo jsonb,
     html text not null,
     done boolean not null default false
   );
   create table public.newsletter_sends (
     newsletter_id uuid not null references public.newsletters (id) on delete cascade,
     member_id uuid not null references public.members (id) on delete cascade,
     sent_at timestamptz not null default now(),
     primary key (newsletter_id, member_id)
   );
   create index newsletter_sends_sent_at on public.newsletter_sends (sent_at);
   alter table public.newsletters enable row level security;
   alter table public.newsletter_sends enable row level security;
   grant select, insert, update, delete on public.newsletters, public.newsletter_sends to service_role;
   ```
2. Vercel → Settings → Environment Variables (Production): `CRON_SECRET`, any long random text. Vercel sends it
   with each daily run, and `/api/newsletter-cron` refuses calls without it. Redeploy once.

Without storage the form still emails; without email it still keeps sign-ups; with neither it asks people to
email instead.

### Trying the admin on your computer

```bash
ADMIN_PASSWORD=pick-one node tools/admin-dev.mjs
```

Open http://127.0.0.1:47824/admin/ . This version saves straight into this folder instead of GitHub, so you can
review the changes with `git diff` before committing them. Sign-ups go to `.members.local.json` (ignored by git)
and emails are printed in the terminal instead of being sent.

## Look

Paper, adire cloth, danfo yellow and lagoon indigo. Styles are in `assets/site.css`, behaviour in `assets/site.js`,
artwork in `assets/art/` (all drawn for the club; the source is `tools/art/draw.mjs`).

| Name | Hex | Used for |
|---|---|---|
| Paper | `#FAE9BE` | Page background, with the paper texture |
| Burgundy | `#7D1A33` | Header, footer, titles, buttons, Chapters events, and the admin side bar |
| Ink | `#35101B` | Text and the dark stripes |
| Danfo yellow | `#FDB515` | The moving strip, yellow bands, footer lettering |
| Indigo | `#1D2462` | Adire bands |
| Pepper | `#DF4327` | Small accents, the sun |
| Cyan, gold, clay | `#00D9FF` `#FFC800` `#BC5225` | The other three kinds of event |
| Leaf | `#1A936F` | One petal of the logo, the only green left |

Lettering is Noto Serif Display (condensed, set in capitals), which covers Yoruba letters, tone marks and ₦.
Text is Hanken Grotesk. Both are free and load from Google Fonts.

## Search engines

`tools/site.mjs` writes everything search engines read, so it stays current when the admin publishes: titles and
descriptions (from `seoTitle` and `seoDescription` in `content/site.json`, or the post's own title and summary), share
previews, structured data for the club and each post, `sitemap.xml` and `robots.txt`. Draft posts are never listed.
`vercel.json` keeps the admin address and the raw content files out of search. The main address is
`https://www.lagoslibraryclub.com/`. `icon-512.png` and `apple-touch-icon.png` are `favicon.svg` on paper.

## Still to do before launch

- **Photos** are licensed stand-ins from Wikimedia Commons (credited in `credits.html`, linked from the About page; the CC BY licences need that credit). Replace them with photos of your own meetings.
- **Event dates, book schedule, meeting times and "free to join"** are placeholders.
- **Posts on Pages** in `content/posts.json` are examples. Replace them with the club's own writing.
- **Contact form** sends to `hello@lagoslibraryclub.example`. Swap in the club's real email or a form service.
