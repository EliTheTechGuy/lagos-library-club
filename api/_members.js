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
import { welcomeEmail, clubNote, newsletter } from '../tools/email.mjs';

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

export async function supaFetch(path, opts = {}) {
  const { url, key } = supa();
  // new sb_secret_ keys go in apikey only; old service_role keys are JWTs and also go in Authorization
  const auth = key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {};
  const r = await fetch(`${url}/rest/v1/${path}`, { ...opts, headers: { apikey: key, ...auth, 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  if (!r.ok) throw new Error(`Supabase said ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const t = await r.text(); // "Prefer: return=minimal" answers 201 with an empty body
  return t ? JSON.parse(t) : null;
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

const fromRow = r => ({ id: String(r.id), created: r.created_at || r.created, name: r.name || '', email: r.email, book: r.book || '', message: r.message || '', unsubscribed: Boolean(r.unsubscribed) });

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

// Adds a list of people at once (the admin's "Add people from a spreadsheet"). Nobody is emailed.
// Anyone whose email is already on the list is left as they are. Returns how many were added and skipped.
const EMAIL_RE = /^[^@\s<>"]{1,64}@[^@\s<>"]{1,190}\.[^@\s<>".]{2,}$/;
export async function importMembers(people) {
  if (!Array.isArray(people) || !people.length) throw new HttpError(400, 'There was nobody in that file to add.');
  if (people.length > 5000) throw new HttpError(400, 'That file has more than 5,000 people. Split it into smaller files.');
  const have = new Set((await listMembers()).map(m => m.email.toLowerCase()));
  const rows = [], skipped = { already: 0, bad: 0 };
  for (const p of people) {
    const email = String(p?.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) { skipped.bad++; continue; }
    if (have.has(email)) { skipped.already++; continue; }
    have.add(email);
    const when = new Date(p.created);
    rows.push({
      name: String(p.name || '').replace(/\s+/g, ' ').trim().slice(0, 120),
      email,
      book: String(p.book || '').trim().slice(0, 200),
      message: String(p.message || '').trim().slice(0, 2000),
      created_at: isNaN(when) || when > new Date() ? new Date().toISOString() : when.toISOString(),
    });
  }
  const s = storeName();
  if (rows.length) {
    if (s === 'supabase') {
      for (let i = 0; i < rows.length; i += 500) await supaFetch('members', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(rows.slice(i, i + 500)) });
    } else {
      const full = rows.map(({ created_at, ...r }) => ({ id: randomUUID(), created: created_at, ...r }));
      if (s === 'upstash') for (let i = 0; i < full.length; i += 200) await redis('HSET', 'members', ...full.slice(i, i + 200).flatMap(m => [m.id, JSON.stringify(m)]));
      else if (s === 'local') await writeFile(localFile(), JSON.stringify([...full, ...(await readLocal())], null, 2));
      else throw new HttpError(500, 'The members list is not connected to storage yet.');
    }
  }
  return { added: rows.length, ...skipped };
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

export async function sendEmail({ to, subject, text, html, replyTo, headers }) {
  if (!emailReady()) return { skipped: true };
  if (env('LOCAL_REPO') && !env('RESEND_SEND_LOCALLY')) { console.log(`[email to ${to}] ${subject}\n${text}\n`); return { local: true }; }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env('RESEND_FROM'), to: [to], subject, text, html, ...(replyTo ? { reply_to: replyTo } : {}), ...(headers ? { headers } : {}) }),
  });
  if (!r.ok) throw new Error(`Resend said ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}

// base: the site's address (https://…), for the welcome email's unsubscribe link once the member has an id
export const unsubLink = (base, id) => `${base}/api/unsubscribe?id=${encodeURIComponent(id)}`;
const unsubHeaders = unsub => ({ 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' });
export function signupEmails(site, m, base) {
  const unsub = m.id && base ? unsubLink(base, m.id) : '';
  return {
    toClub: { to: site.club.contactEmail, replyTo: m.email, ...clubNote(site, m) },
    toMember: { to: m.email, replyTo: site.club.contactEmail, ...welcomeEmail(site, m, unsub), ...(unsub ? { headers: unsubHeaders(unsub) } : {}) },
  };
}

// ---------------------------------------------------------------- newsletters
// links like "events.html" in the editor become full addresses, since an email has no page to be relative to
export function newsletterEmail(site, n, m, base, replyTo) {
  const unsub = unsubLink(base, m.id);
  return {
    from: env('RESEND_FROM'), to: [m.email], ...newsletter(site, n, m, unsub),
    ...(replyTo ? { reply_to: replyTo } : {}),
    headers: unsubHeaders(unsub),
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
