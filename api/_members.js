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

const fromRow = r => ({ id: String(r.id), created: r.created_at || r.created, name: r.name, email: r.email, book: r.book || '', message: r.message || '' });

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

// ---------------------------------------------------------------- email (Resend)
const escHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const textToHtml = t => `<div style="font-family: Georgia, serif; font-size: 16px; line-height: 1.6; color: #1d2a24">${
  String(t).trim().split(/\n{2,}/).map(p => `<p style="margin: 0 0 14px">${escHtml(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>`;
const fill = (t, m) => String(t || '').replace(/\{(name|firstName|email|book)\}/g, (_, k) => k === 'firstName' ? m.name.split(/\s+/)[0] : m[k] || '');

export async function sendEmail({ to, subject, text, replyTo }) {
  if (!emailReady()) return { skipped: true };
  if (env('LOCAL_REPO') && !env('RESEND_SEND_LOCALLY')) { console.log(`[email to ${to}] ${subject}\n${text}\n`); return { local: true }; }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env('RESEND_FROM'), to: [to], subject, text, html: textToHtml(text), ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!r.ok) throw new Error(`Resend said ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}

export function signupEmails(site, m) {
  const s = site.signup || {};
  const club = site.club.contactEmail;
  const lines = [`Name: ${m.name}`, `Email: ${m.email}`, m.book && `A book they loved: ${m.book}`, m.message && `Message:\n${m.message}`].filter(Boolean);
  return {
    toClub: { to: club, replyTo: m.email, subject: `New sign-up: ${m.name}`,
      text: `${m.name} just asked to join the club on the website.\n\n${lines.join('\n')}\n\nReply to this email to write back to them. Everyone who has signed up is under Members in the admin.` },
    toMember: { to: m.email, replyTo: club, subject: fill(s.confirmSubject || 'Welcome to the Lagos Library Club', m),
      text: fill(s.confirmBody || 'Hi {firstName},\n\nThanks for asking to join. We will write within two days with the book and the venue.', m) },
  };
}
