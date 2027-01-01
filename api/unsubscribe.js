import { unsubscribe } from './_members.js';

// The "Stop getting these emails" link in each newsletter (GET from a person, POST from a mail app's one-click button).
const page = (title, text) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Display:wdth,wght@75,600&family=Hanken+Grotesk:wght@400;700&display=swap" rel="stylesheet">
<body style="margin:0;background:#fae9be;font-family:'Hanken Grotesk',Helvetica,Arial,sans-serif;color:#35101b">
<header style="background:#7d1a33;padding:20px 24px"><a href="https://www.lagoslibraryclub.com" style="font-family:'Noto Serif Display',Georgia,serif;font-size:22px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#fff6dd;text-decoration:none">Lagos Library Club</a></header>
<main style="max-width:520px;margin:10vh auto;padding:0 24px">
<h1 style="font-family:'Noto Serif Display',Georgia,serif;font-weight:600;font-size:38px;line-height:1.1;text-transform:uppercase;color:#7d1a33">${title}</h1><p style="font-size:18px;line-height:1.6">${text}</p>
<p><a href="https://www.lagoslibraryclub.com" style="color:#a82b14;font-weight:700">Back to the Lagos Library Club</a></p></main></body></html>`;

export default async function unsub(req, res) {
  const id = new URL(req.url, 'http://x').searchParams.get('id');
  let ok = false;
  try { ok = await unsubscribe(id); } catch (e) { console.error('unsubscribe', e); }
  res.statusCode = ok ? 200 : 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(ok ? page('You’re unsubscribed', 'You won’t get club emails any more. If that was a mistake, just reply to any of our emails and we’ll add you back.')
    : page('Link not recognised', 'This link didn’t match anyone on our list. If you keep getting emails, reply to one and we’ll sort it out.'));
}
