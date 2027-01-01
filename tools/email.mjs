// The look of every email the club sends: welcome, sign-up note and newsletters. Pure functions, no Node:
// the server sends with them (api/_members.js) and the admin previews with them.
// Email apps are old-fashioned: tables for layout, inline styles, PNG/JPG images on full URLs, no SVG.
// Colours and fonts match the website (assets/site.css): burgundy bands, danfo yellow, paper background,
// Noto Serif Display headings and Hanken Grotesk text. Apple Mail and iOS load the fonts;
// Gmail and Outlook fall back to Georgia and Helvetica.
export const SITE = 'https://www.lagoslibraryclub.com';
const C = { paper: '#fae9be', cream: '#fff6dd', ink: '#35101b', muted: '#6e5a4f', burgundy: '#7d1a33', sun: '#fdb515',
  link: '#a82b14', line: '#ecd9a6', onDark: '#f7e6ea',
  // the woven band above the site's footer
  weave: ['#df4327', '#1d2462', '#fdb515', '#35101b', '#df4327', '#1d2462', '#fdb515', '#35101b'] };
const SERIF = `'Noto Serif Display', Georgia, 'Times New Roman', serif`;
const SANS = `'Hanken Grotesk', 'Helvetica Neue', Helvetica, Arial, sans-serif`;

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// plain text with blank lines between paragraphs -> styled paragraphs
export const paragraphs = t => String(t || '').trim().split(/\n{2,}/).filter(Boolean)
  .map(p => `<p style="margin:0 0 16px">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

// HTML from the admin's editor -> the same HTML with email-safe inline styles and full link addresses
export function styleHtml(html) {
  return String(html)
    .replace(/href="(?!https?:|mailto:|#)\/?([^"]*)"/g, (_, p) => `href="${SITE}/${p}"`)
    .replace(/<p>/g, '<p style="margin:0 0 16px">')
    .replace(/<h2>/g, `<h2 style="margin:28px 0 10px;font-family:${SERIF};font-size:26px;line-height:1.2;font-weight:600;color:${C.burgundy}">`)
    .replace(/<h3>/g, `<h3 style="margin:22px 0 8px;font-family:${SANS};font-size:17px;font-weight:700;color:${C.ink}">`)
    .replace(/<blockquote>/g, `<blockquote style="margin:22px 0;padding:4px 0 4px 18px;border-left:4px solid ${C.sun};font-family:${SERIF};font-size:21px;line-height:1.45;color:${C.ink}">`)
    .replace(/<ul>/g, '<ul style="margin:0 0 16px;padding-left:22px">').replace(/<ol>/g, '<ol style="margin:0 0 16px;padding-left:22px">')
    .replace(/<li>/g, '<li style="margin:0 0 6px">')
    .replace(/<a /g, `<a style="color:${C.link};text-decoration:underline" `);
}

export const button = (label, href) => `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 8px"><tr>
<td bgcolor="${C.sun}" style="border-radius:999px"><a href="${esc(href)}" style="display:inline-block;padding:14px 28px;font-family:${SANS};font-size:16px;font-weight:700;color:${C.ink};text-decoration:none;border-radius:999px">${esc(label)}</a></td>
</tr></table>`;

// a cream panel of label/value rows, like the "When the club meets" box on the home page
export function detailsBox(title, rows) {
  const r = rows.filter(([, v]) => v).map(([k, v]) => `<tr>
<td valign="top" style="padding:7px 16px 7px 0;font-family:${SANS};font-size:14px;color:${C.muted};white-space:nowrap">${esc(k)}</td>
<td valign="top" style="padding:7px 0;font-family:${SANS};font-size:15px;font-weight:600;color:${C.ink}">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 8px"><tr>
<td bgcolor="${C.paper}" style="padding:20px 22px;border-radius:14px;border-left:5px solid ${C.burgundy}">
${title ? `<div style="font-family:${SERIF};font-size:21px;font-weight:600;color:${C.burgundy};margin:0 0 8px">${esc(title)}</div>` : ''}
<table role="presentation" cellspacing="0" cellpadding="0" border="0">${r}</table></td></tr></table>`;
}

// The frame, like the website: burgundy header with the logo, paper page, cream card with a woven band,
// burgundy footer with the name in yellow.
export function layout({ preheader = '', photo, photoAlt = '', title, body, footer, tagline = 'One book a month, one long conversation' }) {
  const weave = C.weave.map(c => `<td bgcolor="${c}" height="8" style="height:8px;font-size:0;line-height:0">&nbsp;</td>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Display:wdth,wght@75,600&family=Hanken+Grotesk:wght@400;600;700&display=swap" rel="stylesheet">
<style>a{color:${C.link}} @media (max-width:620px){.card-pad{padding:28px 22px !important}.title{font-size:30px !important}.band{padding:18px 20px !important}}</style>
</head>
<body style="margin:0;padding:0;background:${C.paper};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.paper}">${esc(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${C.paper}" style="background:${C.paper}"><tr><td align="center" style="padding:24px 12px 36px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px">
<tr><td class="band" bgcolor="${C.burgundy}" style="background:${C.burgundy};padding:20px 28px;border-radius:18px 18px 0 0">
  <a href="${SITE}" style="text-decoration:none"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
  <td valign="middle" style="padding-right:12px"><img src="${SITE}/assets/email/logo.png" width="32" height="32" alt="" style="display:block;border:0"></td>
  <td valign="middle" style="font-family:${SERIF};font-size:22px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:${C.cream}">Lagos Library Club</td></tr></table></a>
</td></tr>
<tr><td style="font-size:0;line-height:0"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>${weave}</tr></table></td></tr>
<tr><td bgcolor="${C.cream}" style="background:${C.cream}">
  ${photo ? `<img src="${esc(photo)}" width="600" alt="${esc(photoAlt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0">` : ''}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
  <td class="card-pad" style="padding:36px 40px 34px;font-family:${SANS};font-size:16px;line-height:1.65;color:${C.ink}">
    ${title ? `<h1 class="title" style="margin:0 0 18px;font-family:${SERIF};font-size:36px;line-height:1.08;font-weight:600;letter-spacing:0.01em;text-transform:uppercase;color:${C.burgundy}">${esc(title)}</h1>` : ''}
    ${body}
  </td></tr></table>
</td></tr>
<tr><td style="font-size:0;line-height:0"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>${weave}</tr></table></td></tr>
<tr><td class="band" bgcolor="${C.burgundy}" align="center" style="background:${C.burgundy};padding:26px 28px 28px;border-radius:0 0 18px 18px;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.onDark};text-align:center">
  <div style="font-family:${SERIF};font-size:26px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:${C.sun};margin:0 0 10px">Lagos Library Club</div>
  ${footer || ''}<br><a href="${SITE}" style="color:${C.onDark}">lagoslibraryclub.com</a> &nbsp;·&nbsp; ${esc(tagline)}
</td></tr>
</table></td></tr></table>
</body></html>`;
}

export const photoSrc = id => `${SITE}/assets/img/photo-${id}-960.jpg`;
export const meetingRows = site => [...site.club.meetingTimes.map(t => [t.label, t.value]), ['Where', site.club.where], ['Cost', site.club.cost], ['Bring', site.club.bring]];

// ---------------------------------------------------------------- the three emails
// Every editable word lives in site.json: signup.* (welcome email) and emails.tagline (footer line).
// the first word of their name; "friend" for the few people who never gave one
export const firstName = m => String(m.name || '').trim().split(/\s+/)[0] || 'friend';
const fill = (t, m) => String(t || '').replace(/\{(name|firstName|email|book)\}/g, (_, k) => (k === 'firstName' ? firstName(m) : k === 'name' ? m.name || firstName(m) : m[k] || ''));
const link = href => (/^(https?:|mailto:)/.test(href) ? href : `${SITE}/${String(href || '').replace(/^\//, '')}`);
export const WELCOME_DEFAULTS = {
  confirmSubject: 'Welcome to the Lagos Library Club, {firstName}',
  welcomeTitle: 'Welcome to the club',
  confirmBody: 'Hi {firstName},\n\nThanks for asking to join. We will write within two days with the book and the venue.',
  showPhoto: true, showMeetingTimes: true, buttonLabel: 'See upcoming events', buttonLink: 'events.html',
  footer: 'You’re getting this because you asked to join on lagoslibraryclub.com. Questions? Just reply.',
};

// unsub: the member's own unsubscribe link (left out in the admin's preview until a real member exists)
export function welcomeEmail(site, m, unsub) {
  const s = { ...WELCOME_DEFAULTS, ...(site.signup || {}) };
  const photo = s.photo || { photo: site.home.hero.photo, alt: site.home.hero.alt };
  const text = fill(s.confirmBody, m);
  return {
    subject: fill(s.confirmSubject, m),
    text: text + (unsub ? `\n\n--\nTo stop getting club emails: ${unsub}` : ''),
    html: layout({
      preheader: 'Thanks for joining. Here is how the club works.',
      photo: s.showPhoto ? photoSrc(photo.photo) : null, photoAlt: photo.alt,
      title: fill(s.welcomeTitle, m),
      body: paragraphs(text)
        + (s.showMeetingTimes ? detailsBox(site.common.meetingTimesTitle || 'When the club meets', meetingRows(site)) : '')
        + (s.buttonLabel ? `<div style="height:10px;line-height:10px">&nbsp;</div>${button(fill(s.buttonLabel, m), link(s.buttonLink))}` : ''),
      footer: esc(fill(s.footer, m)) + (unsub ? ` <a href="${esc(unsub)}" style="color:${C.onDark}">Stop getting club emails</a>.` : ''),
      tagline: site.emails?.tagline,
    }),
  };
}

export function clubNote(site, m) {
  const first = firstName(m);
  const rows = [['Name', m.name], ['Email', m.email], ['A book they loved', m.book], ['Message', m.message]];
  return {
    subject: `New sign-up: ${m.name}`,
    text: `${m.name} just asked to join the club on the website.\n\n${rows.filter(r => r[1]).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nReply to this email to write back to them. Everyone who has signed up is under Members in the admin.`,
    html: layout({
      preheader: `${m.name} wants to join the club.`,
      title: `${first} wants to join`,
      body: `<p style="margin:0 0 6px">${esc(m.name)} just filled in the Join form on the website.</p>${detailsBox('', rows)}
<p style="margin:18px 0 6px">Reply to this email to write straight back to ${esc(first)}.</p>
${button(`Write to ${first}`, `mailto:${m.email}`)}
<p style="margin:18px 0 0;font-size:14px;color:${C.muted}">Everyone who has signed up is under <a href="https://admin.lagoslibraryclub.com/" style="color:${C.link}">Members in the admin</a>.</p>`,
      footer: 'A note from the Join form on your website.',
      tagline: site.emails?.tagline,
    }),
  };
}

const htmlToText = html => String(html).replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g, '$2 ($1)').replace(/<li[^>]*>/g, '- ')
  .replace(/<\/(p|h1|h2|h3|blockquote|li|ul|ol)>/g, '\n\n').replace(/<br>/g, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/\n{3,}/g, '\n\n').trim();

// n: {subject, title?, photo?: {photo, alt}, html}; html comes from the admin's editor (already cleaned)
export function newsletter(site, n, m, unsub) {
  const first = firstName(m);
  const body = styleHtml(n.html).replace(/\{firstName\}/g, esc(first)).replace(/\{name\}/g, esc(m.name || first));
  const subject = String(n.subject).replace(/\{firstName\}/g, first);
  const title = n.title ? String(n.title).replace(/\{firstName\}/g, first) : '';
  return {
    subject,
    text: `${title ? title + '\n\n' : ''}${htmlToText(body)}\n\n--\nYou get this because you joined the Lagos Library Club. To stop getting these emails: ${unsub}`,
    html: layout({ preheader: subject, title, photo: n.photo?.photo ? photoSrc(n.photo.photo) : null, photoAlt: n.photo?.alt, body,
      footer: `You get this because you joined the Lagos Library Club. <a href="${esc(unsub)}" style="color:${C.onDark}">Stop getting these emails</a>.`,
      tagline: site.emails?.tagline }),
  };
}
