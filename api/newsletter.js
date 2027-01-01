import { handle, body, HttpError } from './_lib.js';
import { cleanBody } from '../tools/content-rules.mjs';
import { listMembers, newsletterEmail, sendBatch, siteSettings } from './_members.js';
import { startNewsletter, sendDue, status } from './_newsletters.js';
import { SITE } from '../tools/email.mjs';

// For the admin only.
// GET: recent newsletters and how far each has got (they go out in daily batches, see _newsletters.js).
// POST {subject, title, photo, html, test}: test sends one copy to the club email; otherwise the newsletter is saved
// for every member who has not unsubscribed, each as their own email with their own unsubscribe link, and today's
// batch goes out at once. POST {resume: true} sends whatever today's allowance still allows.
export default async function newsletter(req, res) {
  if (req.method === 'GET') return handle(async () => status())(req, res);
  return handle(async r => {
    const b = await body(r);
    if (b.resume) return sendDue();
    const subject = String(b.subject || '').trim().slice(0, 200);
    const html = cleanBody(String(b.html || ''));
    const n = { subject, html, title: String(b.title || '').trim().slice(0, 200), photo: b.photo && /^[a-z0-9]+$/.test(b.photo.photo || '') ? { photo: b.photo.photo, alt: String(b.photo.alt || '').slice(0, 300) } : null };
    if (!subject) throw new HttpError(400, 'Write a subject.');
    if (!html) throw new HttpError(400, 'Write the email first.');
    if (b.test) {
      const site = await siteSettings();
      const club = site.club.contactEmail;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(club) || club.endsWith('.example')) throw new HttpError(400, 'Set the club email under Club details & footer first (and publish), so the test has somewhere to go.');
      const sent = await sendBatch([newsletterEmail(site, { ...n, subject: `[Test] ${subject}` }, { id: 'test', name: 'Test Reader', email: club }, SITE)]);
      return { sent, to: club };
    }
    if (!(await listMembers()).some(m => !m.unsubscribed)) throw new HttpError(400, 'There is nobody to send to yet.');
    return startNewsletter(n);
  }, { method: 'POST' })(req, res);
}
