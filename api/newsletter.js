import { handle, body, HttpError } from './_lib.js';
import { cleanBody } from '../tools/content-rules.mjs';
import { listMembers, newsletterEmail, sendBatch, siteSettings } from './_members.js';

// For the admin only. POST {subject, title, photo, html, test}: test sends one copy to the club email; otherwise it goes to
// every member who has not unsubscribed, each as their own email with their own unsubscribe link.
export default handle(async req => {
  const b = await body(req);
  const subject = String(b.subject || '').trim().slice(0, 200);
  const html = cleanBody(String(b.html || ''));
  const n = { subject, html, title: String(b.title || '').trim().slice(0, 200), photo: b.photo && /^[a-z0-9]+$/.test(b.photo.photo || '') ? { photo: b.photo.photo, alt: String(b.photo.alt || '').slice(0, 300) } : null };
  if (!subject) throw new HttpError(400, 'Write a subject.');
  if (!html) throw new HttpError(400, 'Write the email first.');
  const site = await siteSettings();
  const club = site.club.contactEmail;
  const base = `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
  if (b.test) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(club) || club.endsWith('.example')) throw new HttpError(400, 'Set the club email under Club details & footer first (and publish), so the test has somewhere to go.');
    const sent = await sendBatch([newsletterEmail(site, { ...n, subject: `[Test] ${subject}` }, { id: 'test', name: 'Test Reader', email: club }, base)]);
    return { sent, to: club };
  }
  const to = (await listMembers()).filter(m => !m.unsubscribed);
  if (!to.length) throw new HttpError(400, 'There is nobody to send to yet.');
  const sent = await sendBatch(to.map(m => newsletterEmail(site, n, m, base, club)));
  return { sent };
}, { method: 'POST' });
