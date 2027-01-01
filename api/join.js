import { send } from './_lib.js';
import { siteSettings, storeName, emailReady, findByEmail, addMember, sendEmail, signupEmails } from './_members.js';

// The public Join form posts here (form fields: name, email, book, message; "website" is a trap for bots).
// It keeps the sign-up, emails the club and sends the new member a confirmation. Anyone can call it, so it
// checks everything and never says more than "thanks" or what to fix.
const clip = (v, n) => String(v ?? '').replace(/\s+/g, m => (m.includes('\n') ? '\n' : ' ')).trim().slice(0, n);
const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;

async function fields(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  if (!raw) { const chunks = []; let size = 0; for await (const c of req) { size += c.length; if (size > 20000) break; chunks.push(c); } raw = Buffer.concat(chunks).toString('utf8'); }
  const type = String(req.headers['content-type'] || '');
  if (type.includes('application/json')) { try { return JSON.parse(raw); } catch { return {}; } }
  return Object.fromEntries(new URLSearchParams(raw));
}

export default async function join(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  try {
    const f = await fields(req);
    if (clip(f.website, 200)) return send(res, 200, { ok: true }); // a bot filled the hidden field
    const m = { name: clip(f.name, 120), email: clip(f.email, 200).toLowerCase(), book: clip(f.book, 200), message: String(f.message ?? '').trim().slice(0, 3000) };
    if (!m.name) return send(res, 400, { error: 'Write the name we should greet you by.' });
    if (!EMAIL.test(m.email)) return send(res, 400, { error: 'Write an email address with an @, like name@example.com.' });

    const store = storeName();
    if (!store && !emailReady()) return send(res, 503, { error: 'The form is not switched on yet. Please email us instead.' });
    let kept = false, again = false;
    if (store) {
      try {
        again = Boolean(await findByEmail(m.email));
        if (!again) m.id = (await addMember(m)).id;
        kept = true;
      } catch (e) { console.error('join: storage', e); }
    }
    // the same address twice gets no second round of emails (stops the form being used to send mail to strangers)
    if (again) return send(res, 200, { ok: true });
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const mail = signupEmails(await siteSettings(), m, host ? `https://${host}` : '');
    let clubOk = false;
    try { clubOk = !(await sendEmail(mail.toClub)).skipped; } catch (e) { console.error('join: email to club', e); }
    // nothing kept and nobody told: say so, and send no welcome, so a retry doesn't welcome them twice
    if (!kept && !clubOk) return send(res, 502, { error: 'Not sent: something went wrong on our side. Please try again, or email us.' });
    try { await sendEmail(mail.toMember); } catch (e) { console.error('join: welcome email', e); }
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error('join', e);
    return send(res, 500, { error: 'Not sent: something went wrong on our side. Please try again, or email us.' });
  }
}
