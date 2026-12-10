// Sign-ups from the Join form: where they are kept, and the two emails each one sends.
// Member names and emails are private, so they are never written to the (public) GitHub repo.
// Settings, in Vercel > Project > Settings > Environment Variables:
//   Storage: either Supabase or Upstash Redis. Adding either one from the Vercel Marketplace sets these for you.
//     SUPABASE_URL + SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)   table "members", see README
//     UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL + KV_REST_API_TOKEN)
//   Email (Resend):
//     RESEND_API_KEY   from resend.com > API Keys
//     RESEND_FROM      the sender, on a domain verified in Resend, e.g. Lagos Library Club <hello@lagoslibraryclub.com>
// Locally (LOCAL_REPO set, no storage settings) sign-ups go to .members.local.json, which git ignores.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { HttpError } from './_lib.js';
import { layout, paragraphs, styleHtml, button, detailsBox, heroPhoto, meetingRows, esc as escHtml, SITE } from './_email.js';

const env = k => process.env[k] || '';
const require = createRequire(import.meta.url);

// ---------------------------------------------------------------- settings the editor changes in the admin
export async function siteSettings() {
  if (env('LOCAL_REPO')) return JSON.parse(await readFile(join(env('LOCAL_REPO'), 'content', 'site.json'), 'utf8'));
  return require('../content/site.json'); // bundled with each deploy; every Publish redeploys
}

// ---------------------------------------------------------------- storage
const supa = () => {
  const url = env('SUPABASE_URL') || env('NEXT_PUBLIC_SUPABASE_URL');
  const key = env('SUPABASE_SECRET_KEY') || env('SUPABASE_SERVICE_ROLE_KEY');
  return url && key ? { url: url.replace(/\/+$/, ''), key } : null;
};
const upstash = () => {
  const url = env('UPSTASH_REDIS_REST_URL') || env('KV_REST_API_URL');
  const token = env('UPSTASH_REDIS_REST_TOKEN') || env('KV_REST_API_TOKEN');
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
};
export function storeName() {
  if (supa()) return 'supabase';
  if (upstash()) return 'upstash';
  if (env('LOCAL_REPO')) return 'local';
  return '';
}
export const emailReady = () => Boolean(env('RESEND_API_KEY') && env('RESEND_FROM'));

async function supaFetch(path, opts = {}) {
  const { url, key } = supa();
  // new sb_secret_ keys go in apikey only; old service_role keys are JWTs and also go in Authorization
  const auth = key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {};
  const r = await fetch(`${url}/rest/v1/${path}`, { ...opts, headers: { apikey: key, ...auth, 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  if (!r.ok) throw new Error(`Supabase said ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.status === 204 ? null : r.json();
}
async function redis(...cmd) {
  const { url, token } = upstash();
  const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`Upstash said ${r.status}: ${j.error || ''}`);
  return j.result;
}
const localFile = () => join(env('LOCAL_REPO'), '.members.local.json');
const readLocal = async () => JSON.parse(await readFile(localFile(), 'utf8').catch(() => '[]'));

const fromRow = r => ({ id: String(r.id), created: r.created_at || r.created, name: r.name, email: r.email, book: r.book || '', message: r.message || '', unsubscribed: Boolean(r.unsubscribed) });

export async function listMembers() {
  const s = storeName();
  let rows;
  if (s === 'supabase') rows = await supaFetch('members?select=*&order=created_at.desc');
  else if (s === 'upstash') rows = ((await redis('HVALS', 'members')) || []).map(v => JSON.parse(v));
  else if (s === 'local') rows = await readLocal();
  else throw new HttpError(500, 'The members list is not connected to storage yet. See “Members” in the README.');
  return rows.map(fromRow).sort((a, b) => String(b.created).localeCompare(String(a.created)));
}

export async function findByEmail(email) {
  const s = storeName();
  const e = email.toLowerCase();
  if (s === 'supabase') return (await supaFetch(`members?select=id&email=eq.${encodeURIComponent(e)}&limit=1`))[0] || null;
  return (await listMembers()).find(m => m.email.toLowerCase() === e) || null;
}

export async function addMember(m) {
  const s = storeName();
  const row = { name: m.name, email: m.email.toLowerCase(), book: m.book, message: m.message };
  if (s === 'supabase') return fromRow((await supaFetch('members', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) }))[0]);
  const full = { id: randomUUID(), created: new Date().toISOString(), ...row };
  if (s === 'upstash') await redis('HSET', 'members', full.id, JSON.stringify(full));
  else if (s === 'local') await writeFile(localFile(), JSON.stringify([full, ...(await readLocal())], null, 2));
  else throw new Error('no storage');
  return full;
}

export async function removeMember(id) {
  if (!/^[A-Za-z0-9-]{1,64}$/.test(String(id || ''))) throw new HttpError(400, 'Bad member id.');
  const s = storeName();
  if (s === 'supabase') await supaFetch(`members?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
  else if (s === 'upstash') await redis('HDEL', 'members', id);
  else if (s === 'local') await writeFile(localFile(), JSON.stringify((await readLocal()).filter(m => m.id !== id), null, 2));
  else throw new HttpError(500, 'The members list is not connected to storage yet.');
  return { ok: true };
}

// Marks someone as not wanting newsletters (from the link in each newsletter). Returns false for an unknown id.
export async function unsubscribe(id, value = true) {
  if (!/^[A-Za-z0-9-]{8,64}$/.test(String(id || ''))) return false;
  const s = storeName();
  if (s === 'supabase') return (await supaFetch(`members?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ unsubscribed: value }) })).length > 0;
  if (s === 'upstash') {
    const v = await redis('HGET', 'members', id);
    if (!v) return false;
    await redis('HSET', 'members', id, JSON.stringify({ ...JSON.parse(v), unsubscribed: value }));
    return true;
  }
  if (s === 'local') {
    const all = await readLocal(); const m = all.find(x => x.id === id);
    if (!m) return false;
    m.unsubscribed = value; await writeFile(localFile(), JSON.stringify(all, null, 2)); return true;
  }
  return false;
}

// ---------------------------------------------------------------- email (Resend)
const fill = (t, m) => String(t || '').replace(/\{(name|firstName|email|book)\}/g, (_, k) => k === 'firstName' ? m.name.split(/\s+/)[0] : m[k] || '');

export async function sendEmail({ to, subject, text, html, replyTo }) {
  if (!emailReady()) return { skipped: true };
  if (env('LOCAL_REPO') && !env('RESEND_SEND_LOCALLY')) { console.log(`[email to ${to}] ${subject}\n${text}\n`); return { local: true }; }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env('RESEND_FROM'), to: [to], subject, text, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!r.ok) throw new Error(`Resend said ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}

export function signupEmails(site, m) {
  const s = site.signup || {};
  const club = site.club.contactEmail;
  const first = m.name.split(/\s+/)[0];
  const welcomeText = fill(s.confirmBody || 'Hi {firstName},\n\nThanks for asking to join. We will write within two days with the book and the venue.', m);
  const rows = [['Name', m.name], ['Email', m.email], ['A book they loved', m.book], ['Message', m.message]];
  return {
    toClub: { to: club, replyTo: m.email, subject: `New sign-up: ${m.name}`,
      text: `${m.name} just asked to join the club on the website.\n\n${rows.filter(r => r[1]).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nReply to this email to write back to them. Everyone who has signed up is under Members in the admin.`,
      html: layout({
        preheader: `${m.name} wants to join the club.`,
        title: `${first} wants to join`,
        body: `<p style="margin:0 0 6px">${escHtml(m.name)} just filled in the Join form on the website.</p>${detailsBox('', rows)}
<p style="margin:18px 0 6px">Reply to this email to write straight back to ${escHtml(first)}.</p>
${button(`Write to ${first}`, `mailto:${m.email}`)}
<p style="margin:18px 0 0;font-size:14px;color:#646e65">Everyone who has signed up is under <a href="https://admin.lagoslibraryclub.com/" style="color:#bc5225">Members in the admin</a>.</p>`,
        footer: 'A note from the Join form on your website.',
      }) },
    toMember: { to: m.email, replyTo: club, subject: fill(s.confirmSubject || 'Welcome to the Lagos Library Club', m),
      text: welcomeText,
      html: layout({
        preheader: 'Thanks for joining. Here is how the club works.',
        photo: heroPhoto(site), photoAlt: site.home.hero.alt,
        title: 'Welcome to the club',
        body: `${paragraphs(welcomeText)}${detailsBox(site.common.meetingTimesTitle || 'When the club meets', meetingRows(site))}
<div style="height:10px;line-height:10px">&nbsp;</div>${button('See upcoming events', `${SITE}/events.html`)}`,
        footer: `You’re getting this because you asked to join on lagoslibraryclub.com. Questions? Just reply.`,
      }) },
  };
}

// ---------------------------------------------------------------- newsletters
// links like "events.html" in the editor become full addresses, since an email has no page to be relative to
const htmlToText = html => String(html).replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g, '$2 ($1)').replace(/<li>/g, '- ')
  .replace(/<\/(p|h2|h3|blockquote|li|ul|ol)>/g, '\n\n').replace(/<br>/g, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/\n{3,}/g, '\n\n').trim();

export function newsletterEmail({ subject, html }, m, base, replyTo) {
  const unsub = `${base}/api/unsubscribe?id=${encodeURIComponent(m.id)}`;
  const first = m.name.split(/\s+/)[0];
  const body = styleHtml(html).replace(/\{firstName\}/g, escHtml(first)).replace(/\{name\}/g, escHtml(m.name));
  const subj = String(subject).replace(/\{firstName\}/g, first);
  return {
    from: env('RESEND_FROM'), to: [m.email], subject: subj,
    html: layout({ preheader: subj, body,
      footer: `You get this because you joined the Lagos Library Club. <a href="${escHtml(unsub)}" style="color:#646e65">Stop getting these emails</a>.` }),
    text: `${htmlToText(body)}\n\n--\nYou get this because you joined the Lagos Library Club. To stop getting these emails: ${unsub}`,
    ...(replyTo ? { reply_to: replyTo } : {}),
    headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

// Sends many emails, 100 per request (Resend's batch limit). Returns how many went out.
export async function sendBatch(emails) {
  if (!emailReady()) throw new HttpError(500, 'Email is not set up yet (RESEND_API_KEY and RESEND_FROM).');
  let sent = 0;
  for (let i = 0; i < emails.length; i += 100) {
    const chunk = emails.slice(i, i + 100);
    if (env('LOCAL_REPO') && !env('RESEND_SEND_LOCALLY')) { chunk.forEach(e => console.log(`[newsletter to ${e.to}] ${e.subject}\n${e.text}\n`)); sent += chunk.length; continue; }
    const r = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST', headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' }, body: JSON.stringify(chunk),
    });
    if (!r.ok) {
      const t = (await r.text()).slice(0, 300);
      throw new HttpError(502, sent ? `${sent} emails went out, then Resend refused the rest (${r.status}: ${t}).` : `Resend refused the emails (${r.status}: ${t}).`);
    }
    sent += chunk.length;
  }
  return sent;
}
