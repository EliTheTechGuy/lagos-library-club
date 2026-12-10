// The look of every email the club sends: welcome, sign-up note and newsletters.
// Email apps are old-fashioned: tables for layout, inline styles, PNG/JPG images on full URLs, no SVG.
// Colours and fonts match the website (tools/site.mjs). EB Garamond and Jost load in Apple Mail and iOS;
// Gmail and Outlook fall back to Georgia and Helvetica.
export const SITE = 'https://www.lagoslibraryclub.com';
const C = { cream: '#fbf7ec', sun: '#fcefc4', ink: '#14261f', muted: '#646e65', clay: '#bc5225', line: '#e8e1cc',
  stripe: ['#00d9ff', '#fcd757', '#bc5225', '#1a936f', '#ffc800'] };
const SERIF = `'EB Garamond', Georgia, 'Times New Roman', serif`;
const SANS = `Jost, 'Helvetica Neue', Helvetica, Arial, sans-serif`;

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// plain text with blank lines between paragraphs -> styled paragraphs
export const paragraphs = t => String(t || '').trim().split(/\n{2,}/).filter(Boolean)
  .map(p => `<p style="margin:0 0 16px">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

// HTML from the admin's editor -> the same HTML with email-safe inline styles and full link addresses
export function styleHtml(html) {
  return String(html)
    .replace(/href="(?!https?:|mailto:|#)\/?([^"]*)"/g, (_, p) => `href="${SITE}/${p}"`)
    .replace(/<p>/g, '<p style="margin:0 0 16px">')
    .replace(/<h2>/g, `<h2 style="margin:28px 0 10px;font-family:${SERIF};font-size:26px;line-height:1.2;font-weight:400;color:${C.ink}">`)
    .replace(/<h3>/g, `<h3 style="margin:22px 0 8px;font-family:${SANS};font-size:17px;font-weight:600;color:${C.ink}">`)
    .replace(/<blockquote>/g, `<blockquote style="margin:22px 0;padding:4px 0 4px 18px;border-left:4px solid ${C.stripe[3]};font-family:${SERIF};font-size:21px;line-height:1.45;color:${C.ink}">`)
    .replace(/<ul>/g, '<ul style="margin:0 0 16px;padding-left:22px">').replace(/<ol>/g, '<ol style="margin:0 0 16px;padding-left:22px">')
    .replace(/<li>/g, '<li style="margin:0 0 6px">')
    .replace(/<a /g, `<a style="color:${C.clay};text-decoration:underline" `);
}

export const button = (label, href) => `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 8px"><tr>
<td bgcolor="${C.clay}" style="border-radius:999px"><a href="${esc(href)}" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:16px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:999px">${esc(label)}</a></td>
</tr></table>`;

// a cream panel of label/value rows, like the "When the club meets" box on the home page
export function detailsBox(title, rows) {
  const r = rows.filter(([, v]) => v).map(([k, v]) => `<tr>
<td valign="top" style="padding:7px 16px 7px 0;font-family:${SANS};font-size:14px;color:${C.muted};white-space:nowrap">${esc(k)}</td>
<td valign="top" style="padding:7px 0;font-family:${SANS};font-size:15px;color:${C.ink}">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 8px"><tr>
<td bgcolor="${C.sun}" style="padding:20px 22px;border-radius:10px">
${title ? `<div style="font-family:${SERIF};font-size:21px;color:${C.ink};margin:0 0 8px">${esc(title)}</div>` : ''}
<table role="presentation" cellspacing="0" cellpadding="0" border="0">${r}</table></td></tr></table>`;
}

// The frame: cream page, colour stripe, logo, optional photo, white card, dark footer.
export function layout({ preheader = '', photo, photoAlt = '', title, body, footer }) {
  const stripe = C.stripe.map(c => `<td bgcolor="${c}" height="6" style="height:6px;font-size:0;line-height:0">&nbsp;</td>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500&family=Jost:wght@400;500;600&display=swap" rel="stylesheet">
<style>a{color:${C.clay}} @media (max-width:620px){.card-pad{padding:28px 22px !important}.title{font-size:30px !important}}</style>
</head>
<body style="margin:0;padding:0;background:${C.cream};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.cream}">${esc(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${C.cream}" style="background:${C.cream}"><tr><td align="center" style="padding:28px 12px 36px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px">
<tr><td style="padding:0 4px 18px">
  <a href="${SITE}" style="text-decoration:none"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
  <td valign="middle" style="padding-right:10px"><img src="${SITE}/assets/email/logo.png" width="34" height="34" alt="" style="display:block;border:0"></td>
  <td valign="middle" style="font-family:${SERIF};font-size:23px;color:${C.ink}">Lagos Library Club</td></tr></table></a>
</td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid ${C.line}">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>${stripe}</tr></table>
  ${photo ? `<img src="${esc(photo)}" width="600" alt="${esc(photoAlt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0">` : ''}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
  <td class="card-pad" style="padding:36px 40px 34px;font-family:${SANS};font-size:16px;line-height:1.65;color:${C.ink}">
    ${title ? `<h1 class="title" style="margin:0 0 18px;font-family:${SERIF};font-size:34px;line-height:1.12;font-weight:400;letter-spacing:-0.01em;color:${C.ink}">${esc(title)}</h1>` : ''}
    ${body}
  </td></tr></table>
</td></tr>
<tr><td style="padding:22px 8px 0;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.muted};text-align:center">
  ${footer || ''}<br><a href="${SITE}" style="color:${C.muted}">lagoslibraryclub.com</a> &nbsp;·&nbsp; One book a month, one long conversation
</td></tr>
</table></td></tr></table>
</body></html>`;
}

export const heroPhoto = site => `${SITE}/assets/img/photo-${site.home.hero.photo}-960.jpg`;
export const meetingRows = site => [...site.club.meetingTimes.map(t => [t.label, t.value]), ['Where', site.club.where], ['Cost', site.club.cost], ['Bring', site.club.bring]];
