import { unsubscribe } from './_members.js';

// The "Stop getting these emails" link in each newsletter (GET from a person, POST from a mail app's one-click button).
const page = (title, text) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<body style="margin:0;background:#faf6ec;font-family:Georgia,serif;color:#1d2a24"><main style="max-width:520px;margin:12vh auto;padding:0 24px">
<h1 style="font-weight:normal;font-size:32px">${title}</h1><p style="font-size:18px;line-height:1.6">${text}</p>
<p><a href="https://lagoslibraryclub.com" style="color:#bc5225">Back to the Lagos Library Club</a></p></main></body></html>`;

export default async function unsub(req, res) {
  const id = new URL(req.url, 'http://x').searchParams.get('id');
  let ok = false;
  try { ok = await unsubscribe(id); } catch (e) { console.error('unsubscribe', e); }
  res.statusCode = ok ? 200 : 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(ok ? page('You’re unsubscribed', 'You won’t get club newsletters any more. If that was a mistake, just reply to any of our emails and we’ll add you back.')
    : page('Link not recognised', 'This link didn’t match anyone on our list. If you keep getting emails, reply to one and we’ll sort it out.'));
}
