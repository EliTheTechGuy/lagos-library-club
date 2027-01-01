// Newsletters go out in daily batches, because Resend's free plan sends at most 100 emails a day.
// Pressing "Send" saves the newsletter and sends the first batch at once; a daily job (vercel.json "crons",
// api/newsletter-cron.js) sends the next batch each day until everyone has it. Each person is recorded once
// they are sent to, so nobody gets the same newsletter twice, and people who stop emails midway are skipped.
// NEWSLETTER_DAILY_LIMIT (default 90) leaves room under 100 for the day's welcome emails and sign-up notes.
// Storage: Supabase tables "newsletters" and "newsletter_sends" (SQL in the README), or a local file in dev.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { HttpError } from './_lib.js';
import { storeName, supaFetch, listMembers, newsletterEmail, sendBatch, siteSettings } from './_members.js';
import { SITE } from '../tools/email.mjs';

const env = k => process.env[k] || '';
export const dailyLimit = () => Math.max(1, Math.min(1000, Number(env('NEWSLETTER_DAILY_LIMIT')) || 90));
const startOfTodayUtc = () => new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z').toISOString();

// ---------------------------------------------------------------- storage (Supabase, or a local file)
const localFile = () => join(env('LOCAL_REPO'), '.newsletters.local.json');
const readLocal = async () => JSON.parse(await readFile(localFile(), 'utf8').catch(() => '{"newsletters":[],"sends":[]}'));
const writeLocal = d => writeFile(localFile(), JSON.stringify(d, null, 2));
const missingTable = e => /PGRST205|42P01|relation .* does not exist|Could not find the table/i.test(String(e.message));
async function supa(path, opts) {
  try { return await supaFetch(path, opts); }
  catch (e) {
    if (missingTable(e)) throw new HttpError(500, 'Sending newsletters in daily batches needs a one-time database setup first (the SQL under “Newsletters” in the README).');
    throw e;
  }
}
function store() {
  const s = storeName();
  if (s === 'supabase') return {
    add: async n => (await supa('newsletters', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(n) }))[0],
    pending: () => supa('newsletters?done=eq.false&order=created_at.asc&select=*'),
    recent: () => supa('newsletters?order=created_at.desc&limit=10&select=id,created_at,subject,done'),
    sentTo: async id => (await supa(`newsletter_sends?newsletter_id=eq.${encodeURIComponent(id)}&select=member_id`)).map(r => r.member_id),
    sentToday: async () => (await supa(`newsletter_sends?sent_at=gte.${encodeURIComponent(startOfTodayUtc())}&select=member_id`)).length,
    record: (id, memberIds) => supa('newsletter_sends', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(memberIds.map(member_id => ({ newsletter_id: id, member_id }))) }),
    finish: id => supa(`newsletters?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ done: true }) }),
  };
  if (s === 'local') return {
    add: async n => { const d = await readLocal(); const row = { id: randomUUID(), created_at: new Date().toISOString(), done: false, ...n }; d.newsletters.push(row); await writeLocal(d); return row; },
    pending: async () => (await readLocal()).newsletters.filter(n => !n.done),
    recent: async () => (await readLocal()).newsletters.slice(-10).reverse(),
    sentTo: async id => (await readLocal()).sends.filter(x => x.newsletter_id === id).map(x => x.member_id),
    sentToday: async () => (await readLocal()).sends.filter(x => x.sent_at >= startOfTodayUtc()).length,
    record: async (id, ids) => { const d = await readLocal(); d.sends.push(...ids.map(member_id => ({ newsletter_id: id, member_id, sent_at: new Date().toISOString() }))); await writeLocal(d); },
    finish: async id => { const d = await readLocal(); d.newsletters.find(n => n.id === id).done = true; await writeLocal(d); },
  };
  throw new HttpError(500, 'Sending newsletters in daily batches needs the members list in Supabase.');
}

// ---------------------------------------------------------------- sending
// Saves a newsletter to go to every member who gets emails, then sends today's batch.
export async function startNewsletter(n) {
  const saved = await store().add({ subject: n.subject, title: n.title || '', photo: n.photo || null, html: n.html });
  const run = await sendDue();
  return { id: saved.id, ...run };
}

// Sends as many waiting emails as today's allowance leaves, oldest newsletter first. Safe to run more than once.
export async function sendDue() {
  const st = store();
  const site = await siteSettings();
  const club = site.club.contactEmail;
  let left = dailyLimit() - (await st.sentToday());
  let sent = 0, error = '';
  const members = (await listMembers()).filter(m => !m.unsubscribed);
  for (const n of await st.pending()) {
    const done = new Set(await st.sentTo(n.id));
    const waiting = members.filter(m => !done.has(m.id));
    if (!waiting.length) { await st.finish(n.id); continue; }
    if (left <= 0) break;
    const batch = waiting.slice(0, left);
    for (let i = 0; i < batch.length; i += 100) {
      const chunk = batch.slice(i, i + 100);
      try { await sendBatch(chunk.map(m => newsletterEmail(site, n, m, SITE, club))); }
      catch (e) { error = e.message; break; } // try the rest again tomorrow
      await st.record(n.id, chunk.map(m => m.id));
      sent += chunk.length; left -= chunk.length;
    }
    if (error) break;
    if (batch.length === waiting.length) await st.finish(n.id);
  }
  return { sent, error, ...(await status()) };
}

// For the admin: recent newsletters and how far each has got.
export async function status() {
  const st = store();
  const members = (await listMembers()).filter(m => !m.unsubscribed);
  const ids = new Set(members.map(m => m.id));
  const list = [];
  for (const n of await st.recent()) {
    const sent = (await st.sentTo(n.id)).length;
    const left = n.done ? 0 : members.length - (await st.sentTo(n.id)).filter(id => ids.has(id)).length;
    list.push({ id: n.id, created: n.created_at, subject: n.subject, done: Boolean(n.done) || left <= 0, sent, left: Math.max(0, left) });
  }
  return { daily: dailyLimit(), newsletters: list };
}
