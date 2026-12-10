// Shared by the admin site (in the browser) and its API (on Vercel): cleans post bodies and checks content
// before it is saved, so a bad paste or a typo can never break the public pages.

const ALLOWED = new Set(['p', 'h2', 'h3', 'strong', 'em', 'blockquote', 'ul', 'ol', 'li', 'a', 'br']);
const RENAME = { b: 'strong', i: 'em', h1: 'h2', h4: 'h3', h5: 'h3', h6: 'h3', div: 'p' };
const BLOCK = new Set(['p', 'h2', 'h3', 'blockquote', 'ul', 'ol', 'li']);
const safeHref = h => /^(https?:\/\/|mailto:|[a-z0-9-]+\.html(#[\w-]*)?$|#[\w-]+$)/i.test(h.trim());
const escAttr = v => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Keeps only simple formatting tags, drops every attribute except a safe link href, and puts one block per line
// (the page builder indents the body line by line).
export function cleanBody(html) {
  let out = '';
  const stack = [];
  const re = /<!--[\s\S]*?-->|<(script|style|template|iframe|object|svg|math)\b[\s\S]*?<\/\1\s*>|<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>|([^<]+)|(<)/g;
  let m;
  while ((m = re.exec(String(html ?? '')))) {
    const [, , close, rawTag, attrs, text, lt] = m;
    if (text != null) { out += text.replace(/>/g, '&gt;'); continue; }
    if (lt) { out += '&lt;'; continue; }
    if (!rawTag) continue;
    let tag = rawTag.toLowerCase();
    tag = RENAME[tag] || tag;
    if (!ALLOWED.has(tag)) continue;
    if (tag === 'br') { out += '<br>'; continue; }
    if (close) {
      const i = stack.lastIndexOf(tag);
      if (i < 0) continue;
      while (stack.length > i) out += `</${stack.pop()}>`;
      if (BLOCK.has(tag)) out += '\n';
      continue;
    }
    let open = tag;
    if (tag === 'a') {
      const h = /href\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs || '');
      const href = h ? (h[2] ?? h[3] ?? h[4]).replace(/&amp;/g, '&') : '';
      if (!href || !safeHref(href)) continue;
      open = `a class="link" href="${escAttr(href)}"`;
    }
    if (BLOCK.has(tag) && tag !== 'li') out += '\n';
    out += `<${open}>`;
    stack.push(tag);
  }
  while (stack.length) out += `</${stack.pop()}>`;
  return out.split('\n').map(l => l.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim())
    .map(l => (l && !/^<\/?(p|h2|h3|blockquote|ul|ol|li)\b/.test(l) ? `<p>${l.replace(/^(<br>)+|(<br>)+$/g, '')}</p>` : l))
    .filter(l => l && !/^<(p|h2|h3|li)>(<br>|\s)*<\/\1>$/.test(l)).join('\n');
}

export const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'post';

const KINDS = ['meeting', 'circle', 'swap', 'author'];
const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d));

// Returns a list of problems in plain words (empty when the content is fine to publish).
export function checkContent({ site, events, posts, photos }) {
  const errs = [];
  const ids = new Set((photos || []).map(p => p.id));
  if (!Array.isArray(photos) || !photos.length) errs.push('There must be at least one photo.');
  for (const p of photos || []) {
    if (!/^[a-z0-9]+$/.test(p.id)) errs.push(`A photo has a bad id: ${p.id}`);
    if (!(p.width > 0 && p.height > 0)) errs.push(`Photo ${p.id} is missing its size.`);
  }
  const photoOk = (id, where) => { if (!ids.has(id)) errs.push(`${where}: choose a photo.`); };
  if (!Array.isArray(events)) errs.push('Events are missing.');
  (events || []).forEach((e, i) => {
    const n = `Event ${i + 1}${e.title ? ` (“${e.title}”)` : ''}`;
    if (!KINDS.includes(e.kind)) errs.push(`${n}: choose a kind of event.`);
    if (!String(e.title || '').trim()) errs.push(`${n}: write a title.`);
    if (!isDate(e.date)) errs.push(`${n}: choose a date.`);
    if (e.time && !/^\d{2}:\d{2}$/.test(e.time)) errs.push(`${n}: the time should look like 18:30.`);
  });
  if (!Array.isArray(posts)) errs.push('Posts are missing.');
  const slugs = new Set();
  const live = (posts || []).filter(p => !p.draft);
  if (!live.length) errs.push('Keep at least one published post: the Pages page needs one.');
  (posts || []).forEach((p, i) => {
    const n = `Post ${i + 1}${p.title ? ` (“${p.title}”)` : ''}`;
    if (!String(p.title || '').trim()) errs.push(`${n}: write a title.`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug || '')) errs.push(`${n}: the web address can only use a-z, 0-9 and dashes.`);
    if (slugs.has(p.slug)) errs.push(`${n}: another post already uses the web address “${p.slug}”.`);
    slugs.add(p.slug);
    if (!isDate(p.date)) errs.push(`${n}: choose a date.`);
    if (!String(p.excerpt || '').trim()) errs.push(`${n}: write a short summary.`);
    if (!String(p.body || '').trim()) errs.push(`${n}: the post has no text.`);
    photoOk(p.photo, n);
  });
  if (!site || !site.club) { errs.push('Site settings are missing.'); return errs; }
  for (const [k, page] of Object.entries(site)) if (page && page.hero) {
    photoOk(page.hero.photo, `The ${k} page`);
    if (!String(page.hero.title || '').trim()) errs.push(`The ${k} page: write a heading.`);
  }
  photoOk(site.home.visitPhoto.photo, 'Home page, meeting photo');
  photoOk(site.about.storyPhoto.photo, 'About page, story photo');
  photoOk(site.about.expectPhoto.photo, 'About page, “what to expect” photo');
  site.about.month.forEach((m, i) => photoOk(m.photo, `About page, month step ${i + 1}`));
  photoOk(site.contact.formPhoto.photo, 'Contact page photo');
  if (site.signup?.showPhoto && site.signup.photo) photoOk(site.signup.photo.photo, 'Welcome email photo');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.club.contactEmail || '')) errs.push('Club details: the contact email does not look right.');
  return errs;
}
