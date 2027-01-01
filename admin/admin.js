// Lagos Library Club admin. One page, no build step, no dependencies.
// It loads content/*.json through /api/content, lets the editor change it, and publishes it back in one commit.
// The same renderer as the public site (tools/site.mjs) draws the previews, so what you see is what goes live.
import { renderSite, eventWhen, clock, fmtDate } from '/tools/site.mjs';
import { cleanBody, slugify, checkContent } from '/tools/content-rules.mjs';
import { welcomeEmail, clubNote, newsletter } from '/tools/email.mjs';

const KIND = {
  meeting: { color: 'var(--burgundy)' }, circle: { color: 'var(--cyan)' }, swap: { color: 'var(--gold)' }, author: { color: 'var(--clay)' },
};
const PUBLIC_URL = 'https://lagoslibraryclub.com';

// ---------------------------------------------------------------- tiny DOM helper
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k));
  return el;
}
const $app = document.getElementById('app');
const ICON = {
  up: '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M7 11V3M3.5 6.5 7 3l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  down: '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M7 3v8M3.5 7.5 7 11l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  del: '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 4h8M5.5 4V2.5h3V4M4 4l.6 7.5h4.8L10 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const iconBtn = (name, title, onclick, disabled) => h('button', { class: 'icon-btn', type: 'button', title, 'aria-label': title, onclick, disabled, html: ICON[name] });

// ---------------------------------------------------------------- API
async function api(path, opts = {}) {
  const r = await fetch(path, { credentials: 'same-origin', headers: opts.body ? { 'Content-Type': 'application/json' } : {}, ...opts, body: opts.body && JSON.stringify(opts.body) });
  const j = await r.json().catch(() => ({ error: `The server answered ${r.status}.` }));
  if (r.status === 401 && path !== '/api/login') { state.content = null; renderSignIn('You were signed out. Please sign in again.'); throw new Error('signed out'); }
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong.'), { status: r.status });
  return j;
}

// ---------------------------------------------------------------- state
const state = { content: null, versions: null, saved: '', view: 'events', edit: null, busy: false };
const snapshot = () => JSON.stringify(state.content);
const dirty = () => state.content && snapshot() !== state.saved;
const photoUrl = (id, size = '500') => `/assets/img/photo-${id}-${size}.jpg`;
const photoById = id => state.content.photos.find(p => p.id === id);
const today = () => new Date().toISOString().slice(0, 10);

function toast(msg, error) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: `toast${error ? ' toast--error' : ''}`, role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), error ? 9000 : 4000);
}
function changed() {
  const s = document.querySelector('.bar__status');
  const pub = document.querySelector('[data-publish]');
  const d = dirty();
  if (s) { s.className = `bar__status${d ? ' dirty' : ''}`; s.textContent = d ? 'Unpublished changes' : 'Everything is published'; }
  if (pub) pub.disabled = !d || state.busy;
}
window.addEventListener('beforeunload', e => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

// path helpers: ['site', 'home', 'hero', 'title']
const get = (path, o = state.content) => path.reduce((a, k) => (a == null ? a : a[k]), o);
function set(path, v) { const last = path[path.length - 1]; get(path.slice(0, -1))[last] = v; changed(); }

// ---------------------------------------------------------------- sign in
function renderSignIn(message) {
  const pw = h('input', { type: 'password', id: 'pw', autocomplete: 'current-password', required: true });
  const err = h('p', { class: 'hint', role: 'alert', style: 'color: var(--red); margin: 12px 0 0' }, message || '');
  const btn = h('button', { class: 'btn btn--primary', type: 'submit', style: 'width: 100%; justify-content: center; margin-top: 18px' }, 'Sign in');
  $app.replaceChildren(h('div', { class: 'signin' }, h('form', {
    class: 'signin__card',
    onsubmit: async e => {
      e.preventDefault();
      btn.disabled = true; btn.textContent = 'Signing in…'; err.textContent = '';
      try { await api('/api/login', { method: 'POST', body: { password: pw.value } }); await boot(); }
      catch (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = 'Sign in'; pw.select(); }
    },
  },
  h('div', { class: 'signin__art', 'aria-hidden': 'true' }, h('img', { src: '/assets/art/scene-phone.webp', alt: '' }), h('img', { src: '/assets/art/bus-phone.webp', alt: '' })),
  h('h1', {}, 'Club admin'),
  h('p', {}, 'Edit the Lagos Library Club website: events, posts, photos and every page’s text.'),
  h('div', { class: 'field' }, h('label', { for: 'pw' }, 'Password'), pw),
  btn, err)));
  pw.focus();
}

// ---------------------------------------------------------------- shell
const NAV = [
  ['Content', [['events', 'Events', 'var(--pink)'], ['posts', 'Posts', 'var(--clay)'], ['reading', 'Reading list', 'var(--gold)'], ['photos', 'Photos', 'var(--cyan)']]],
  ['Club', [['members', 'Members', 'var(--cream)'], ['newsletter', 'Send an email', 'var(--cream)'], ['emails', 'Email templates', 'var(--cream)']]],
  ['Page text', [['page:home', 'Home'], ['page:about', 'About'], ['page:events', 'Events page'], ['page:pages', 'Pages (posts) page'], ['page:contact', 'Contact'], ['club', 'Club details & footer']]],
];
const TITLES = { emails: 'Email templates', members: 'Members', newsletter: 'Send an email to members', events: 'Events', posts: 'Posts', reading: 'Reading list', photos: 'Photos', club: 'Club details & footer', 'page:home': 'Home page', 'page:about': 'About page', 'page:events': 'Events page', 'page:pages': 'Pages (posts) page', 'page:contact': 'Contact page' };

const fresh = new WeakSet(); // events and posts added in this visit, dropped again if left empty
function go(view, edit = null) {
  const list = state.content[view];
  const target = Array.isArray(list) && typeof edit === 'number' ? list[edit] : null;
  const empty = { events: e => !e.title.trim() && !e.date && !e.line.trim(), posts: p => !p.title.trim() && !p.excerpt.trim() && !cleanBody(p.body) };
  for (const k of ['events', 'posts']) state.content[k] = state.content[k].filter(x => x === target || !fresh.has(x) || !empty[k](x));
  if (target) edit = state.content[view].indexOf(target);
  changed();
  state.view = view; state.edit = edit; render(); window.scrollTo(0, 0);
}

function render() {
  const side = h('nav', { class: 'side', 'aria-label': 'Sections' },
    h('a', { class: 'side__logo', href: PUBLIC_URL, target: '_blank', rel: 'noopener' }, h('img', { src: '/favicon.svg', alt: '' }), 'Club admin'),
    NAV.map(([group, items]) => [h('div', { class: 'side__group' }, group),
      items.map(([v, label, color]) => h('button', { type: 'button', 'aria-current': state.view === v ? 'true' : 'false', onclick: () => go(v) },
        h('span', { class: 'dot', style: color && `background:${color}` }), label))]),
    h('div', { class: 'side__foot' },
      h('a', { href: PUBLIC_URL, target: '_blank', rel: 'noopener' }, 'Open the live site ↗'),
      h('button', { type: 'button', onclick: signOut }, 'Sign out')));
  const bar = h('header', { class: 'bar' },
    h('h1', { class: 'bar__title' }, state.edit != null ? editTitle() : TITLES[state.view]),
    h('span', { class: 'bar__status' }),
    h('button', { class: 'btn', type: 'button', onclick: () => openPreview() }, 'Preview'),
    h('button', { class: 'btn btn--primary', type: 'button', 'data-publish': true, onclick: publish }, 'Publish changes'));
  const main = h('div', { class: `content${['emails', 'newsletter'].includes(state.view) ? ' content--wide' : ''}` }, view());
  $app.replaceChildren(h('div', { class: 'shell' }, side, h('div', { class: 'main' }, bar, main)));
  // on a phone the sections are a row to swipe: bring the open one into view
  const on = side.querySelector('[aria-current="true"]');
  if (on && side.scrollWidth > side.clientWidth) side.scrollLeft = on.offsetLeft - (side.clientWidth - on.offsetWidth) / 2;
  changed();
}
function editTitle() {
  if (state.view === 'events') return state.edit === 'new' ? 'New event' : 'Edit event';
  if (state.view === 'posts') return 'Edit post';
  return TITLES[state.view];
}
function view() {
  if (state.view === 'events') return state.edit != null ? eventEditor(state.edit) : eventsList();
  if (state.view === 'posts') return state.edit != null ? postEditor(state.edit) : postsList();
  if (state.view === 'reading') return readingView();
  if (state.view === 'photos') return photosView();
  if (state.view === 'club') return form(CLUB_SCHEMA);
  if (state.view === 'members') return membersView();
  if (state.view === 'newsletter') return newsletterView();
  if (state.view === 'emails') return emailsView();
  if (state.view.startsWith('page:')) return form(PAGE_SCHEMA[state.view.slice(5)]);
  return h('p', {}, 'Not found');
}

async function signOut() {
  if (dirty() && !(await ask('Sign out without publishing?', 'Your unpublished changes will be lost.', 'Sign out'))) return;
  await api('/api/login', { method: 'DELETE' });
  state.content = null; state.saved = '';
  renderSignIn();
}

// ---------------------------------------------------------------- small dialogs (no browser pop-ups)
function ask(title, text, okLabel = 'OK', danger) {
  return new Promise(resolve => {
    const close = v => { m.remove(); resolve(v); };
    const m = h('div', { class: 'modal', onclick: e => { if (e.target === m) close(false); } },
      h('div', { class: 'modal__box modal__box--small', role: 'dialog', 'aria-modal': 'true' },
        h('div', { class: 'modal__head' }, h('h2', {}, title)),
        text && h('p', { class: 'hint' }, text),
        h('div', { class: 'toolbar-row', style: 'justify-content: flex-end; margin: 0' },
          h('button', { class: 'btn', type: 'button', onclick: () => close(false) }, 'Cancel'),
          h('button', { class: `btn ${danger ? 'btn--danger' : 'btn--primary'}`, type: 'button', onclick: () => close(true) }, okLabel))));
    document.body.append(m);
    m.querySelector('.btn--primary, .btn--danger').focus();
  });
}

// ---------------------------------------------------------------- generic fields
// a list of times, so AM and PM show whatever clock the browser uses
function timeField(path, label) {
  const now = get(path) || '';
  const times = Array.from({ length: 96 }, (_, i) => `${String(i >> 2).padStart(2, '0')}:${String(i % 4 * 15).padStart(2, '0')}`);
  if (now && !times.includes(now)) times.push(now), times.sort();
  const id = 'f-' + path.join('-');
  const pick = h('select', { id, oninput: e => set(path, e.target.value) }, h('option', { value: '' }, 'No time'), times.map(t => h('option', { value: t }, clock(t))));
  pick.value = now;
  return h('div', { class: 'field' }, h('label', { for: id }, label), pick);
}
function textField(path, label, { multiline, help, type = 'text', placeholder } = {}) {
  const id = 'f-' + path.join('-');
  const input = multiline
    ? h('textarea', { id, rows: multiline === true ? 3 : multiline, placeholder, oninput: e => set(path, e.target.value) })
    : h('input', { id, type, placeholder, oninput: e => set(path, e.target.value) });
  input.value = get(path) ?? '';
  return h('div', { class: 'field' }, h('label', { for: id }, label), input, help && h('small', {}, help));
}
function photoField(path, label, { altPath, help } = {}) {
  const imgEl = h('img', { class: 'photo-field__img', alt: '' });
  const show = () => { imgEl.src = photoUrl(get(path)); };
  show();
  return h('div', { class: 'field' }, h('span', { class: 'label' }, label),
    h('div', { class: 'photo-field' }, imgEl, h('div', { class: 'photo-field__side' },
      h('div', {}, h('button', { class: 'btn btn--small', type: 'button', onclick: () => pickPhoto(get(path), id => {
        set(path, id);
        const p = photoById(id);
        if (altPath && p?.alt) { set(altPath, p.alt); const a = document.getElementById('f-' + altPath.join('-')); if (a) a.value = p.alt; }
        show();
      }) }, 'Change photo')),
      altPath && textField(altPath, 'Describe the photo (for blind readers and search engines)', { multiline: 2 }),
      help && h('small', {}, help))));
}
function heroFields(base) {
  return h('div', { class: 'fields' },
    textField([...base, 'title'], 'Big heading'),
    textField([...base, 'lead'], 'Text under the heading', { multiline: 2 }),
    photoField([...base, 'photo'], 'Top photo', { altPath: [...base, 'alt'] }),
    textField([...base, 'pos'], 'Photo focus point', { help: 'Which part of the photo stays in view when it is cropped, as “left% top%”. 50% 50% is the centre; 50% 30% keeps more of the top.' }));
}
// a list of rows, each with the given sub-fields; strings when sub is null
function listField(path, label, sub, { add = {}, addLabel = 'Add', help, min = 0 } = {}) {
  const wrap = h('div', { class: 'field' });
  const draw = () => {
    const arr = get(path);
    wrap.replaceChildren(h('span', { class: 'label' }, label), help ? h('small', {}, help) : '',
      h('div', { class: 'rowlist' }, arr.map((row, i) => h('div', { class: 'row' },
        h('div', { class: 'row__fields', style: `--cols: ${sub ? Math.min(sub.filter(s => !s.wide).length, 3) : 1}` },
          sub ? sub.map(s => s.photo
            ? h('div', { style: 'grid-column: 1 / -1' }, photoField([...path, i, s.key], s.label, { altPath: s.alt ? [...path, i, s.alt] : null }))
            : h('div', { style: s.wide ? 'grid-column: 1 / -1' : '' }, textField([...path, i, s.key], s.label, { multiline: s.multiline, placeholder: s.placeholder })))
            : textField([...path, i], `${label.replace(/s$/, '')} ${i + 1}`, { multiline: 3 })),
        h('div', { class: 'row__tools' },
          iconBtn('up', 'Move up', () => { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); changed(); draw(); }, i === 0),
          iconBtn('down', 'Move down', () => { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); changed(); draw(); }, i === arr.length - 1),
          iconBtn('del', 'Remove', () => { arr.splice(i, 1); changed(); draw(); }, arr.length <= min))))),
      h('div', {}, h('button', { class: 'btn btn--small', type: 'button', onclick: () => { arr.push(sub ? structuredClone(add) : ''); changed(); draw(); } }, `+ ${addLabel}`)));
  };
  draw();
  return wrap;
}

// schema forms: [{title, hint, fields: [...]}]; field: [type, path(relative to site), label, opts]
function form(sections) {
  return sections.map(sec => h('section', { class: 'card' },
    h('h2', {}, sec.title), sec.hint && h('p', { class: 'hint' }, sec.hint),
    h('div', { class: 'fields' }, sec.fields.map(([type, rel, label, opts = {}]) => {
      const path = ['site', ...rel.split('.')];
      if (type === 'text') return textField(path, label, opts);
      if (type === 'check') return h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: Boolean(get(path)), onchange: e => set(path, e.target.checked) }), ' ', label);
      if (type === 'long') return textField(path, label, { multiline: true, ...opts });
      if (type === 'hero') return heroFields(path);
      if (type === 'photo') return photoField([...path, 'photo'], label, { altPath: [...path, 'alt'], ...opts });
      if (type === 'list') return listField(path, label, opts.sub, opts);
      if (type === 'strings') return listField(path, label, null, opts);
      if (type === 'pair') return h('div', { class: 'fields fields--2' }, opts.map(([r, l, o]) => textField(['site', ...r.split('.')], l, o)));
      return null;
    }))));
}
const seo = p => ({ title: 'Search engines and sharing', hint: 'What Google and WhatsApp show when someone shares this page.', fields: [['text', `${p}.seoTitle`, 'Page title'], ['long', `${p}.seoDescription`, 'Short description']] });

const PAGE_SCHEMA = {
  home: [
    { title: 'Top of the page', fields: [['hero', 'home.hero']] },
    { title: '“When the club meets” box', hint: 'The meeting times, cost and address shown here are edited under Club details & footer.', fields: [
      ['text', 'home.visitTitle', 'Heading'], ['text', 'home.visitLink', 'Link to the events page'], ['photo', 'home.visitPhoto', 'Photo beside the box']] },
    { title: 'Reading list section', hint: 'The books themselves are under Reading list.', fields: [
      ['text', 'home.readingTitle', 'Heading'], ['pair', '', '', [['home.readingIntro', 'Text under the heading'], ['home.readingLink', 'Link text']]]] },
    { title: '“How we read” statement', fields: [
      ['text', 'home.statementLabel', 'Heading'],
      ['long', 'home.statement', 'Statement', { help: 'Put *stars* around words to make them stand out, like *what they think*.' }]] },
    seo('home'),
  ],
  about: [
    { title: 'Top of the page', fields: [['hero', 'about.hero']] },
    { title: 'Story', fields: [['text', 'about.storyTitle', 'Heading'], ['strings', 'about.story', 'Paragraphs', { addLabel: 'Add paragraph', min: 1 }], ['text', 'about.storyLink', 'Link to the events page'], ['photo', 'about.storyPhoto', 'Photo']] },
    { title: 'How a month works', fields: [['text', 'about.monthTitle', 'Heading'], ['text', 'about.monthIntro', 'Text under the heading'],
      ['list', 'about.month', 'Steps', { sub: [{ key: 'title', label: 'Step heading' }, { key: 'text', label: 'Text', multiline: 2, wide: true }, { key: 'photo', alt: 'alt', label: 'Photo', photo: true }], add: { title: '', text: '', photo: 'c877', alt: '' }, addLabel: 'Add step', min: 1 }]] },
    { title: 'What to expect', fields: [['text', 'about.expectTitle', 'Heading'], ['pair', '', '', [['about.expectIntro', 'Text under the heading'], ['about.expectLink', 'Link to the questions']]],
      ['list', 'about.expect', 'Points', { sub: [{ key: 'title', label: 'Point' }, { key: 'text', label: 'Detail', wide: true }], add: { title: '', text: '' }, addLabel: 'Add point' }],
      ['photo', 'about.expectPhoto', 'Photo']] },
    seo('about'),
  ],
  events: [
    { title: 'Top of the page', fields: [['hero', 'events.hero'], ['text', 'events.heroButton', 'Button text']] },
    { title: 'Upcoming events list', hint: 'The events themselves are under Events.', fields: [['text', 'events.upcomingTitle', 'Heading'], ['pair', '', '', [['events.intro', 'Text under the heading'], ['events.joinLink', 'Link text']]]] },
    { title: 'Kinds of event', fields: [['text', 'events.kindsTitle', 'Heading'], ['text', 'events.kindsIntro', 'Text under the heading'],
      ...['meeting', 'circle', 'swap', 'author'].map(k => ['pair', '', '', [[`events.kinds.${k}.name`, 'Name'], [`events.kinds.${k}.text`, 'Description']]])] },
    seo('events'),
  ],
  pages: [
    { title: 'Top of the page', fields: [['hero', 'pages.hero'], ['text', 'pages.heroButton', 'Button text']] },
    { title: 'Post list', fields: [['text', 'pages.postsTitle', 'Heading'], ['text', 'pages.postsIntro', 'Text under the heading', { help: '{count} is replaced by the number of posts.' }],
      ['pair', '', '', [['pages.readPost', '“Read the post” link'], ['pages.backToPosts', '“Back to all posts” link']]], ['text', 'pages.moreTitle', 'Heading above other posts (on each post)']] },
    seo('pages'),
  ],
  contact: [
    { title: 'Top of the page', fields: [['hero', 'contact.hero']] },
    { title: 'Join form', hint: 'Where the form sends to is under Club details & footer.', fields: [['text', 'contact.joinTitle', 'Heading'], ['text', 'contact.joinIntro', 'Text under the heading'],
      ['pair', '', '', [['contact.formName', 'Name label'], ['contact.formEmail', 'Email label']]], ['pair', '', '', [['contact.formBook', 'Book label'], ['contact.formMessage', 'Message label']]],
      ['pair', '', '', [['contact.formButton', 'Button'], ['contact.formSent', 'Thank-you message']]], ['photo', 'contact.formPhoto', 'Photo beside the form']] },
    { title: 'Questions', fields: [['text', 'contact.faqTitle', 'Heading'], ['pair', '', '', [['contact.faqIntro', 'Text under the heading'], ['contact.faqLink', 'Link text']]],
      ['list', 'contact.faq', 'Questions', { sub: [{ key: 'q', label: 'Question', wide: true }, { key: 'a', label: 'Answer', multiline: 2, wide: true }], add: { q: '', a: '' }, addLabel: 'Add question' }]] },
    { title: 'Bottom band on this page', fields: [['text', 'contact.footerTitle', 'Heading'], ['text', 'contact.footerLead', 'Text']] },
    seo('contact'),
  ],
};
const CLUB_SCHEMA = [
  { title: 'Meeting times', hint: 'Shown on the home page, in the moving yellow strip and in the footer of every page.', fields: [
    ['text', 'common.meetingTimesTitle', 'Heading in the footer'],
    ['list', 'club.meetingTimes', 'Times', { sub: [{ key: 'label', label: 'What', placeholder: 'Meeting' }, { key: 'value', label: 'When', placeholder: 'Last Saturday, 3 pm' }], add: { label: '', value: '' }, addLabel: 'Add a time', min: 1 }]] },
  { title: 'Where and how', hint: 'The cost and what to bring also run in the moving yellow strip.', fields: [
    ['long', 'club.homeAddress', 'Address on the home page', { multiline: 2, help: 'Each line shows on its own line.' }],
    ['pair', '', '', [['club.where', 'Address in the footer'], ['club.whereNote', 'Note under it']]],
    ['pair', '', '', [['club.cost', 'Cost'], ['club.bring', 'What to bring']]],
    ['text', 'club.contactEmail', 'Email the join form sends to', { type: 'email' }]] },
  { title: 'Buttons and footer band', hint: 'Used on every page except Contact, which has its own band text.', fields: [
    ['text', 'common.joinButton', 'Main button (“Join the club”)'],
    ['text', 'common.footerTitle', 'Footer band heading'], ['text', 'common.footerLead', 'Footer band text']] },
];

// ---------------------------------------------------------------- members (sign-ups from the Join form)
// Kept in private storage, not in the site's content: changes here happen at once, with no Publish.
const EMAIL_SCHEMA = [
  { title: 'Welcome email', hint: 'Sent to each person straight after they fill in the Join form. Replies go to the club email (Club details & footer).', fields: [
    ['text', 'signup.confirmSubject', 'Subject'],
    ['text', 'signup.welcomeTitle', 'Big heading'],
    ['long', 'signup.confirmBody', 'Message', { multiline: 9, help: 'Leave a blank line between paragraphs. {firstName} becomes their first name, {name} their full name, {book} the book they wrote down.' }],
    ['check', 'signup.showPhoto', 'Show a photo at the top'],
    ['photo', 'signup.photo', 'Photo'],
    ['check', 'signup.showMeetingTimes', 'Show the meeting times box (from Club details & footer)'],
    ['pair', '', '', [['signup.buttonLabel', 'Button text (leave empty for no button)'], ['signup.buttonLink', 'Button goes to', { placeholder: 'events.html' }]]],
    ['text', 'signup.footer', 'Small print under the email']] },
  { title: 'Every email', fields: [['text', 'emails.tagline', 'Line at the very bottom, after the web address']] },
];
// a live picture of an email, redrawn as the editor types
function emailPreview(make) {
  const frame = h('iframe', { class: 'email-frame', title: 'Email preview' });
  const fit = () => { try { frame.style.height = frame.contentDocument.documentElement.scrollHeight + 'px'; } catch {} };
  frame.addEventListener('load', fit);
  let t;
  const draw = () => { clearTimeout(t); t = setTimeout(() => { frame.srcdoc = make(); }, 150); };
  draw();
  return { frame, draw };
}
const SAMPLE = { id: 'sample', name: 'Chioma Eze', email: 'chioma@example.com', book: 'Stay With Me', message: 'I love long novels and just moved to Yaba.' };
function emailsView() {
  const tabs = [['Welcome email', () => welcomeEmail(state.content.site, SAMPLE, '#').html], ['Sign-up note to the club', () => clubNote(state.content.site, SAMPLE).html]];
  let cur = 0;
  const pv = emailPreview(() => tabs[cur][1]());
  const tabBtns = tabs.map(([l], i) => h('button', { class: `btn btn--small${i === cur ? ' btn--primary' : ''}`, type: 'button', onclick: () => { cur = i; tabBtns.forEach((b, k) => b.classList.toggle('btn--primary', k === i)); pv.draw(); } }, l));
  const edit = h('div', { oninput: pv.draw, onchange: pv.draw, onclick: () => setTimeout(pv.draw, 300) }, form(EMAIL_SCHEMA));
  return h('div', { class: 'email-split' },
    h('div', {}, h('p', { class: 'hint' }, 'Change the words and pictures in the club’s emails. Press Publish changes to start using them. The sign-up note to the club has a fixed layout.'), edit),
    h('div', { class: 'email-split__preview' }, h('div', { class: 'toolbar-row' }, tabBtns), h('p', { class: 'hint' }, 'Preview with a made-up member, Chioma.'), pv.frame));
}
const csvCell = v => /[",\n]/.test(v = String(v ?? '')) ? `"${v.replace(/"/g, '""')}"` : v;
// ---- adding people from a spreadsheet (a CSV file, e.g. a Mailchimp "audience export")
function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(v => v.trim()));
}
// "ogechi" -> "Ogechi", "  Layo " -> "Layo"; names someone typed with capitals are kept as they are
const tidyName = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/(^|[\s-])([a-z])(?=[a-z]*(?:[\s-]|$))/g, (m, a, b) => a + b.toUpperCase());
// US dates as Mailchimp writes them (9/4/2025 6:53), or anything the browser can read
function csvDate(v) {
  const m = String(v || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  const d = m ? new Date(Date.UTC(+m[3], m[1] - 1, +m[2], +(m[4] || 12), +(m[5] || 0))) : new Date(v);
  return v && !isNaN(d) ? d.toISOString() : '';
}
function peopleFromCsv(text) {
  const [head = [], ...rows] = parseCsv(text);
  const col = (...names) => head.findIndex(x => names.includes(x.trim().toLowerCase()));
  const email = col('email address', 'email', 'e-mail', 'email_address');
  if (email < 0) throw new Error('That file has no column called “Email” or “Email Address”.');
  const name = col('name', 'full name'), first = col('first name', 'fname', 'first'), last = col('last name', 'lname', 'last');
  const when = [col('optin_time'), col('date_added'), col('signed up', 'created', 'date')].find(i => i >= 0) ?? -1;
  const book = col('a book they loved', 'book'), message = col('message');
  const unsub = col('unsub_time');
  const at = (r, i) => (i >= 0 ? r[i] || '' : '');
  return rows.filter(r => !at(r, unsub).trim()).map(r => ({
    email: at(r, email).trim(),
    name: tidyName(name >= 0 ? at(r, name) : `${at(r, first)} ${at(r, last)}`),
    created: csvDate(at(r, when)),
    book: at(r, book), message: at(r, message),
  })).filter(p => p.email);
}
function membersView() {
  const box = h('div', {}, h('p', { class: 'hint' }, 'Loading the members list…'));
  const fmt = d => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  let query = '', show = 'all', sortBy = 'joined', sortDir = -1; // kept while the list redraws
  const draw = ({ setup, members }) => {
    const warn = [];
    if (!setup.storage) warn.push('The members list is not connected to storage yet, so sign-ups are not being kept. Elisha can set this up (see “Members” in the README).');
    if (!setup.email) warn.push('Sign-up emails are not switched on yet, so nobody is emailed when someone joins.');
    const download = () => {
      const rows = [['Name', 'Email', 'A book they loved', 'Message', 'Signed up', 'Newsletters'], ...members.map(m => [m.name, m.email, m.book, m.message, m.created, m.unsubscribed ? 'Stopped' : 'Yes'])];
      const a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv' })), download: `lagos-library-club-members-${today()}.csv` });
      document.body.append(a); a.click(); a.remove();
    };
    const pick = h('input', { type: 'file', accept: '.csv,text/csv', hidden: true, onchange: async e => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      let people;
      try { people = peopleFromCsv(await f.text()); } catch (x) { return toast(x.message, true); }
      const have = new Set(members.map(m => m.email.toLowerCase()));
      const fresh = new Set(people.map(p => p.email.toLowerCase()).filter(e => !have.has(e)));
      if (!fresh.size) return toast(people.length ? `All ${people.length} ${people.length === 1 ? 'person' : 'people'} in “${f.name}” ${people.length === 1 ? 'is' : 'are'} already on the members list. Is that the right file?` : `There was nobody to add in “${f.name}”.`, true);
      const already = people.length - fresh.size;
      if (!(await ask(`Add ${fresh.size} ${fresh.size === 1 ? 'person' : 'people'} to the members list?`,
        `Found ${people.length} in “${f.name}”.${already ? ` ${already === 1 ? '1 of them is' : `${already} of them are`} already on the list and ${already === 1 ? 'stays' : 'stay'} as they are.` : ''} Only names, emails and sign-up dates are added. Nobody is emailed now, but they will get your newsletters.`, 'Add them'))) return;
      try {
        const r = await api('/api/members', { method: 'POST', body: { people } });
        toast(`Added ${r.added} ${r.added === 1 ? 'person' : 'people'} to the members list.`);
        box.replaceChildren(h('p', { class: 'hint' }, 'Loading the members list…'));
        draw(await api('/api/members'));
      } catch (x) { if (x.message !== 'signed out') toast(x.message, true); }
    } });
    const copy = async () => { await navigator.clipboard.writeText(members.map(m => m.email).join(', ')); toast(`Copied ${members.length} email address${members.length === 1 ? '' : 'es'}.`); };
    const remove = async m => {
      if (!(await ask(`Remove ${m.name || m.email}?`, 'They are taken off the members list straight away. This cannot be undone.', 'Remove', true))) return;
      try { await api(`/api/members?id=${encodeURIComponent(m.id)}`, { method: 'DELETE' }); members.splice(members.indexOf(m), 1); draw({ setup, members }); toast(`${m.name || m.email} was removed.`); }
      catch (x) { toast(x.message, true); }
    };
    const toggle = async m => {
      try { await api(`/api/members?id=${encodeURIComponent(m.id)}&newsletter=${m.unsubscribed ? 'on' : 'off'}`, { method: 'PATCH' }); m.unsubscribed = !m.unsubscribed; draw({ setup, members }); }
      catch (x) { toast(x.message, true); }
    };
    const body = h('tbody');
    const shown = h('span');
    const rows = () => {
      const q = query.trim().toLowerCase();
      const key = { name: m => (m.name || m.email).toLowerCase(), joined: m => String(m.created || ''), news: m => (m.unsubscribed ? 1 : 0) }[sortBy];
      const list = members
        .filter(m => !q || `${m.name} ${m.email} ${m.book}`.toLowerCase().includes(q))
        .filter(m => show === 'all' || (show === 'on' ? !m.unsubscribed : m.unsubscribed))
        .sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * sortDir || String(b.created).localeCompare(String(a.created)); });
      shown.textContent = list.length !== members.length ? `${list.length} of ${members.length} shown` : '';
      heads.forEach(([k, th]) => { th.setAttribute('aria-sort', k === sortBy ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'); th.querySelector('.arrow').textContent = k === sortBy ? (sortDir > 0 ? ' ↑' : ' ↓') : ''; });
      body.replaceChildren(...(list.length ? list.map(m => h('tr', { class: m.unsubscribed ? 'is-off' : '' },
        h('td', {}, h('b', {}, m.name || h('i', {}, 'No name')),
          m.book && h('div', { class: 'member-extra' }, 'Loved: ', m.book),
          m.message && h('div', { class: 'member-extra', title: m.message }, m.message)),
        h('td', {}, h('a', { href: `mailto:${m.email}` }, m.email)),
        h('td', { class: 'member-when' }, fmt(m.created)),
        h('td', {}, h('button', { class: `member-toggle${m.unsubscribed ? ' is-off' : ''}`, type: 'button', title: m.unsubscribed ? 'They don’t get newsletters. Click to send them again.' : 'They get newsletters. Click to stop.', onclick: () => toggle(m) }, m.unsubscribed ? 'Stopped' : 'Yes')),
        h('td', { class: 'member-del' }, iconBtn('del', `Remove ${m.name || m.email}`, () => remove(m)))))
        : [h('tr', {}, h('td', { colspan: 5, class: 'hint' }, `Nobody matches “${query.trim()}”.`))]));
    };
    // click a heading to sort by it; click again to flip the order
    const sortHead = (k, label, first) => {
      const th = h('th', { class: 'sortable' }, h('button', { type: 'button', title: `Sort by ${label.toLowerCase()}`, onclick: () => { if (sortBy === k) sortDir = -sortDir; else { sortBy = k; sortDir = first; } rows(); } }, label, h('span', { class: 'arrow' })));
      return [k, th];
    };
    const heads = [sortHead('name', 'Name', 1), sortHead('joined', 'Joined', -1), sortHead('news', 'Newsletters', 1)];
    const filter = h('select', { 'aria-label': 'Show', onchange: e => { show = e.target.value; rows(); } },
      h('option', { value: 'all' }, 'Everyone'), h('option', { value: 'on' }, 'Getting newsletters'), h('option', { value: 'off' }, 'Newsletters stopped'));
    filter.value = show;
    const search = h('input', { type: 'search', placeholder: 'Search by name or email', 'aria-label': 'Search members', value: query, oninput: e => { query = e.target.value; rows(); } });
    rows();
    box.replaceChildren(
      ...warn.map(w => h('p', { class: 'notice' }, w)),
      h('p', { class: 'hint' }, `Everyone who filled in the Join form or was added from a spreadsheet, newest first. Changes here happen straight away. You don’t need to press Publish.`),
      h('div', { class: 'toolbar-row' },
        h('b', {}, `${members.length} member${members.length === 1 ? '' : 's'}`),
        members.length ? h('button', { class: 'btn', type: 'button', onclick: download }, 'Download as spreadsheet') : null,
        members.length ? h('button', { class: 'btn', type: 'button', onclick: copy }, 'Copy all email addresses') : null,
        setup.storage ? h('button', { class: 'btn', type: 'button', title: 'Add everyone in a CSV file, such as a Mailchimp export. Nobody is emailed.', onclick: () => pick.click() }, 'Add people from a spreadsheet') : null, pick),
      members.length ? h('div', {},
        h('div', { class: 'member-search' }, search, filter, h('span', { class: 'hint' }, shown)),
        h('div', { class: 'member-table-wrap' }, h('table', { class: 'member-table' },
          h('thead', {}, h('tr', {}, heads[0][1], h('th', {}, 'Email'), heads[1][1], heads[2][1], h('th', {}, h('span', { class: 'sr' }, 'Remove')))),
          body)))
        : h('div', { class: 'empty' }, 'No sign-ups yet. When someone fills in the Join form on the Contact page, they show up here.'));
  };
  api('/api/members').then(draw).catch(x => { if (x.message !== 'signed out') box.replaceChildren(h('p', { class: 'notice' }, x.message)); });
  return [box, h('p', { class: 'hint', style: 'margin-top: 24px' }, 'The welcome email new members get is under ', h('a', { href: '#', onclick: e => { e.preventDefault(); go('emails'); } }, 'Email templates'), '.')];
}

// ---------------------------------------------------------------- newsletter (an email to every member)
// The draft is kept in this browser until it is sent, so closing the tab loses nothing.
const DRAFT_KEY = 'llc-newsletter-draft';
function newsletterView() {
  const draft = { subject: '', title: '', html: '', photo: null, ...JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}') };
  const pv = emailPreview(() => newsletter(state.content.site, { ...draft, html: cleanBody(draft.html) || '<p>Your message shows here.</p>' }, SAMPLE, '#').html);
  const save = () => { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); pv.draw(); };
  const titleIn = h('input', { id: 'nl-title', type: 'text', placeholder: 'Optional, e.g. The last meeting of the year', value: draft.title, oninput: e => { draft.title = e.target.value; save(); } });
  const pic = h('div', {});
  const drawPic = () => pic.replaceChildren(draft.photo
    ? h('div', { class: 'photo-field' }, h('img', { class: 'photo-field__img', src: photoUrl(draft.photo.photo), alt: '' }), h('div', { class: 'photo-field__side' },
      h('div', {}, h('button', { class: 'btn btn--small', type: 'button', onclick: choosePic }, 'Change photo'), ' ', h('button', { class: 'btn btn--small', type: 'button', onclick: () => { draft.photo = null; save(); drawPic(); } }, 'Remove photo'))))
    : h('button', { class: 'btn btn--small', type: 'button', onclick: choosePic }, 'Add a photo at the top'));
  function choosePic() { pickPhoto(draft.photo?.photo, id => { draft.photo = { photo: id, alt: photoById(id)?.alt || '' }; save(); drawPic(); }); }
  drawPic();
  const subject = h('input', { id: 'nl-subject', type: 'text', placeholder: 'December: our book and the next meeting', value: draft.subject, oninput: e => { draft.subject = e.target.value; save(); } });
  const who = h('p', { class: 'hint' }, 'Checking who will get it…');
  let count = 0, daily = 90, whoText = () => {};
  // newsletters still going out, and the last few that finished
  const going = h('div', {});
  const drawGoing = ({ daily: d, newsletters }) => {
    daily = d; whoText();
    const fmt = x => new Date(x).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    going.replaceChildren(...(newsletters.length ? [h('section', { class: 'card sending' }, h('h3', {}, 'Sent and sending'),
      h('p', { class: 'hint' }, `Newsletters go out ${d} a day, because of the email service’s daily limit. The rest follow each morning, and nobody gets one twice.`),
      h('ul', { class: 'sending__list' }, newsletters.map(n => h('li', {},
        h('b', {}, n.subject), h('span', { class: 'hint' }, ` · ${fmt(n.created)} · `),
        n.done ? h('span', { class: 'tag' }, `Sent to ${n.sent}`) : h('span', { class: 'tag tag--draft' }, `${n.sent} sent, ${n.left} to go`)))),
      newsletters.some(n => !n.done) ? h('button', { class: 'btn btn--small', type: 'button', onclick: async e => {
        e.target.disabled = true;
        try { const r = await api('/api/newsletter', { method: 'POST', body: { resume: true } }); drawGoing(r); toast(r.error ? r.error : r.sent ? `Sent ${r.sent} more.` : 'Today’s allowance is used up. The rest go out tomorrow.', Boolean(r.error)); }
        catch (x) { if (x.message !== 'signed out') toast(x.message, true); }
        e.target.disabled = false;
      } }, 'Send today’s batch now') : null)] : []));
  };
  api('/api/newsletter').then(drawGoing).catch(x => { if (x.message !== 'signed out') going.replaceChildren(h('p', { class: 'notice' }, x.message)); });
  const sendBtn = h('button', { class: 'btn btn--primary', type: 'button', disabled: true, onclick: () => send(false) }, 'Send to members');
  const testBtn = h('button', { class: 'btn', type: 'button', onclick: () => send(true) }, 'Send me a test');
  api('/api/members').then(({ setup, members }) => {
    count = members.filter(m => !m.unsubscribed).length;
    const off = members.length - count;
    if (!setup.email) { who.className = 'notice'; who.textContent = 'Email is not switched on yet, so nothing can be sent. Elisha can set this up (see the README).'; return; }
    whoText = () => { who.textContent = `It goes to ${count} member${count === 1 ? '' : 's'}${off ? ` (${off} asked not to get emails)` : ''}, each as their own email with a link to stop getting them${count > daily ? `, ${daily} a day` : ''}.`; };
    whoText();
    sendBtn.textContent = `Send to ${count} member${count === 1 ? '' : 's'}`;
    sendBtn.disabled = !count;
  }).catch(x => { if (x.message !== 'signed out') { who.className = 'notice'; who.textContent = x.message; } });
  async function send(test) {
    draft.html = cleanBody(draft.html); save();
    if (!draft.subject.trim()) return toast('Write a subject first.', true);
    if (!draft.html) return toast('Write the email first.', true);
    const days = Math.ceil(count / daily);
    if (!test && !(await ask(`Send this to ${count} member${count === 1 ? '' : 's'}?`, `“${draft.subject.trim()}” can’t be taken back once it starts. ${days > 1 ? `It goes out ${daily} a day (the email service’s daily limit), so everyone has it in about ${days} days. Nobody gets it twice.` : 'It goes out straight away.'} Sending yourself a test first is a good idea.`, 'Send'))) return;
    const btn = test ? testBtn : sendBtn; const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const r = await api('/api/newsletter', { method: 'POST', body: { subject: draft.subject, title: draft.title, photo: draft.photo, html: draft.html, test } });
      if (test) toast(`Test sent to ${r.to}. Check that inbox.`);
      else {
        const mine = r.newsletters.find(x => x.id === r.id);
        toast(r.error ? `Saved, but sending stopped: ${r.error} It tries again tomorrow.` : `Sent to ${r.sent} today.${mine?.left ? ` The other ${mine.left} go out over the next days.` : ''}`, Boolean(r.error));
        localStorage.removeItem(DRAFT_KEY); render(); return;
      }
    } catch (x) { if (x.message !== 'signed out') toast(x.message, true); }
    btn.disabled = false; btn.textContent = label;
  }
  return [
    h('p', { class: 'hint' }, 'Write an email to everyone on the members list: the month’s book, the next meeting, news. Nothing here needs Publish.'),
    h('div', { class: 'email-split' }, h('div', {},
    h('section', { class: 'card' }, h('div', { class: 'fields' },
      h('div', { class: 'field' }, h('label', { for: 'nl-subject' }, 'Subject'), subject),
      h('div', { class: 'field' }, h('label', { for: 'nl-title' }, 'Big heading'), titleIn),
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Photo'), pic),
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Message'),
        richText(null, { get: () => draft.html, set: v => { draft.html = v; save(); } }, 'Email text'),
        h('small', {}, '{firstName} becomes each member’s first name, as in “Hi {firstName},”. Your draft is kept on this computer until you send it.')))),
    who,
    h('div', { class: 'toolbar-row' }, testBtn, sendBtn), going),
    h('div', { class: 'email-split__preview' }, h('p', { class: 'hint' }, 'Preview, as Chioma would see it.'), pv.frame)),
  ];
}

// ---------------------------------------------------------------- events
function eventsList() {
  const evs = state.content.events.map((e, i) => ({ e, i })).sort((a, b) => (a.e.date + a.e.time).localeCompare(b.e.date + b.e.time));
  const past = evs.filter(x => x.e.date < today());
  const names = state.content.site.events.kinds;
  const item = ({ e, i }) => {
    const d = new Date(e.date + 'T12:00:00');
    return h('div', { class: `item${e.date < today() ? ' item--past' : ''}`, onclick: () => go('events', i), role: 'button', tabindex: 0, onkeydown: k => k.key === 'Enter' && go('events', i) },
      h('div', { class: `item__when stamp stamp--${e.kind}`, style: `--k:${KIND[e.kind]?.color}` }, h('b', {}, d.getDate()), h('span', {}, d.toLocaleString('en-GB', { month: 'short' })), e.time ? h('span', {}, clock(e.time)) : null),
      h('div', {}, h('div', { class: 'item__title' }, e.title || '(no title)'), h('div', { class: 'item__meta' }, e.line),
        h('div', { style: 'margin-top: 6px' }, h('span', { class: 'tag' }, h('span', { class: 'dot', style: `background:${KIND[e.kind]?.color}` }), names[e.kind]?.name || e.kind), ' ',
          h('span', { class: 'item__meta' }, eventWhen(e)))),
      h('span', { class: 'btn btn--small' }, 'Edit'));
  };
  return [
    h('p', { class: 'hint' }, 'Everything on the Events page, in date order. Add an event, then press Publish changes at the top to put it on the site.'),
    h('div', { class: 'toolbar-row' }, h('button', { class: 'btn btn--primary', type: 'button', onclick: () => go('events', 'new') }, '+ Add event'),
      past.length ? h('button', { class: 'btn', type: 'button', onclick: async () => {
        if (!(await ask(`Remove ${past.length} past event${past.length > 1 ? 's' : ''}?`, 'They are taken off the Events page when you publish.', 'Remove'))) return;
        state.content.events = state.content.events.filter(e => e.date >= today()); changed(); render();
      } }, `Remove ${past.length} past event${past.length > 1 ? 's' : ''}`) : null),
    evs.length ? h('div', { class: 'list' }, evs.map(item)) : h('div', { class: 'empty' }, 'No events yet.'),
  ];
}
function eventEditor(i) {
  const isNew = i === 'new';
  const e = isNew ? { kind: 'meeting', title: '', line: '', date: '', time: '15:00' } : state.content.events[i];
  if (isNew) { fresh.add(e); state.content.events.push(e); state.edit = i = state.content.events.length - 1; changed(); }
  const path = ['events', i];
  const names = state.content.site.events.kinds;
  const when = h('small', {}, e.date ? `Shows as: ${eventWhen(e)}` : '');
  const upd = () => { when.textContent = e.date ? `Shows as: ${eventWhen(e)}` : ''; };
  return h('div', { class: 'card' }, h('div', { class: 'fields' },
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Kind of event'), h('div', { class: 'kinds', role: 'radiogroup' },
      Object.keys(KIND).map(k => h('label', {}, h('input', { type: 'radio', name: 'kind', value: k, checked: e.kind === k, onchange: () => set([...path, 'kind'], k) }),
        h('span', { class: 'dot', style: `background:${KIND[k].color}` }), names[k].name)))),
    textField([...path, 'title'], 'Title', { placeholder: 'Monthly meeting: Things Fall Apart' }),
    textField([...path, 'line'], 'One line about it', { placeholder: 'Venue sent a week before.' }),
    h('div', { class: 'fields fields--2', oninput: upd },
      textField([...path, 'date'], 'Date', { type: 'date' }), timeField([...path, 'time'], 'Start time')),
    when,
    h('div', { class: 'toolbar-row', style: 'margin: 8px 0 0' },
      h('button', { class: 'btn btn--primary', type: 'button', onclick: () => {
        const errs = [];
        if (!e.title.trim()) errs.push('Write a title.');
        if (!e.date) errs.push('Choose a date.');
        if (errs.length) return toast(errs.join(' '), true);
        go('events'); toast('Event ready. Press Publish changes to put it on the site.');
      } }, 'Done'),
      h('button', { class: 'btn btn--danger', type: 'button', style: 'margin-left: auto', onclick: async () => {
        if (!(await ask('Delete this event?', e.title, 'Delete', true))) return;
        state.content.events.splice(i, 1); changed(); go('events');
      } }, 'Delete event'))));
}

// ---------------------------------------------------------------- posts
function postsList() {
  const posts = state.content.posts.map((p, i) => ({ p, i })).sort((a, b) => b.p.date.localeCompare(a.p.date));
  return [
    h('p', { class: 'hint' }, 'Posts appear on the Pages page, newest first, and each one gets its own page. Save a post as a draft to keep it off the site while you work on it.'),
    h('div', { class: 'toolbar-row' }, h('button', { class: 'btn btn--primary', type: 'button', onclick: () => {
      const p = { slug: '', date: today(), tag: 'Club news', author: 'the club', title: '', excerpt: '', photo: state.content.photos[0].id, alt: state.content.photos[0].alt, pos: '50% 50%', body: '<p></p>', draft: true };
      fresh.add(p); state.content.posts.unshift(p); changed(); go('posts', 0);
    } }, '+ New post')),
    h('div', { class: 'list' }, posts.map(({ p, i }) => h('div', { class: 'item', role: 'button', tabindex: 0, onclick: () => go('posts', i), onkeydown: k => k.key === 'Enter' && go('posts', i) },
      h('img', { class: 'item__thumb', src: photoUrl(p.photo), alt: '' }),
      h('div', {}, h('div', { class: 'item__title' }, p.title || '(no title)'), h('div', { class: 'item__meta' }, `${fmtDate(p.date)} · ${p.tag}`),
        p.draft ? h('div', { style: 'margin-top: 6px' }, h('span', { class: 'tag tag--draft' }, 'Draft: not on the site')) : null),
      h('span', { class: 'btn btn--small' }, 'Edit')))),
  ];
}
function postEditor(i) {
  const p = state.content.posts[i];
  const path = ['posts', i];
  const slugAuto = !p.slug;
  const tags = [...new Set(state.content.posts.map(x => x.tag).filter(Boolean))];
  const slugInput = textField([...path, 'slug'], 'Web address', { help: `The post will live at ${PUBLIC_URL}/post-${p.slug || '…'}.html` });
  const titleField = textField([...path, 'title'], 'Title');
  titleField.querySelector('input').addEventListener('input', ev => {
    if (slugAuto) { const s = slugify(ev.target.value); set([...path, 'slug'], s); slugInput.querySelector('input').value = s; }
  });
  slugInput.querySelector('input').addEventListener('input', ev => { slugInput.querySelector('small').textContent = `The post will live at ${PUBLIC_URL}/post-${ev.target.value || '…'}.html`; });
  const draft = h('label', { class: 'check' },
    h('input', { type: 'checkbox', checked: !!p.draft, onchange: ev => set([...path, 'draft'], ev.target.checked || undefined) }),
    'Draft: keep this post off the site for now');
  return [
    h('section', { class: 'card' }, h('div', { class: 'fields' },
      titleField,
      textField([...path, 'excerpt'], 'Short summary', { multiline: 2, help: 'Shown on the Pages list and under the title.' }),
      h('div', { class: 'fields fields--2' },
        textField([...path, 'date'], 'Date', { type: 'date' }),
        (() => { const f = textField([...path, 'tag'], 'Label', { help: 'For example: ' + tags.join(', ') }); f.querySelector('input').setAttribute('list', 'tags'); return f; })()),
      h('datalist', { id: 'tags' }, tags.map(t => h('option', { value: t }))),
      h('div', { class: 'fields fields--2' }, textField([...path, 'author'], 'Written by'), slugInput),
      draft)),
    h('section', { class: 'card' }, h('h2', {}, 'Photo'), h('div', { class: 'fields', style: 'margin-top: 12px' },
      photoField([...path, 'photo'], 'Photo at the top', { altPath: [...path, 'alt'] }),
      textField([...path, 'pos'], 'Photo focus point', { help: '50% 50% is the centre of the photo. Lower the second number to keep more of the top in view.' }))),
    h('section', { class: 'card' }, h('h2', {}, 'Text'), h('p', { class: 'hint' }, 'Write or paste the post. Use the buttons for headings, quotes and lists.'), richText([...path, 'body'])),
    h('div', { class: 'toolbar-row' },
      h('button', { class: 'btn btn--primary', type: 'button', onclick: () => {
        p.body = cleanBody(p.body);
        const errs = checkContent({ ...state.content, posts: [p] }).filter(x => x.startsWith('Post'));
        if (errs.length) return toast(errs.map(x => x.replace(/^Post 1 \(“[^”]*”\)|^Post 1/, '')).map(x => x.replace(/^: /, '')).join('\n'), true);
        go('posts'); toast(p.draft ? 'Saved as a draft. It stays off the site.' : 'Post ready. Press Publish changes to put it on the site.');
      } }, 'Done'),
      h('button', { class: 'btn', type: 'button', onclick: () => openPreview(`post-${p.slug}.html`, true) }, 'Preview this post'),
      h('button', { class: 'btn btn--danger', type: 'button', style: 'margin-left: auto', onclick: async () => {
        if (!(await ask('Delete this post?', `“${p.title || 'Untitled'}” is taken off the site when you publish.`, 'Delete', true))) return;
        state.content.posts.splice(i, 1); changed(); go('posts');
      } }, 'Delete post')),
  ];
}
// store: {get, set} to keep the text somewhere other than the site content (the newsletter draft)
function richText(path, store = { get: () => get(path), set: v => set(path, v) }, label = 'Post text') {
  const area = h('div', { class: 'rte__area', contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': label, html: store.get() });
  document.execCommand('defaultParagraphSeparator', false, 'p');
  const sync = () => store.set(area.innerHTML);
  area.addEventListener('input', sync);
  area.addEventListener('blur', () => store.set(cleanBody(area.innerHTML)));
  area.addEventListener('paste', e => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    const clean = html ? cleanBody(html) : text.split(/\n{2,}/).map(t => `<p>${t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')}</p>`).join('');
    document.execCommand('insertHTML', false, clean);
  });
  const cmd = (c, v) => () => { area.focus(); document.execCommand(c, false, v); sync(); };
  const tools = [['Paragraph', cmd('formatBlock', 'p')], ['Heading', cmd('formatBlock', 'h2')], ['Small heading', cmd('formatBlock', 'h3')],
    ['B', cmd('bold')], ['I', cmd('italic')], ['Quote', cmd('formatBlock', 'blockquote')], ['• List', cmd('insertUnorderedList')], ['1. List', cmd('insertOrderedList')],
    ['Link', () => {
      const sel = window.getSelection();
      const range = sel.rangeCount ? sel.getRangeAt(0) : null;
      linkDialog(url => { area.focus(); if (range) { sel.removeAllRanges(); sel.addRange(range); } document.execCommand(url ? 'createLink' : 'unlink', false, url); sync(); });
    }]];
  return h('div', { class: 'rte' }, h('div', { class: 'rte__tools' }, tools.map(([l, f]) => h('button', { type: 'button', onmousedown: e => e.preventDefault(), onclick: f, style: l === 'B' ? 'font-weight:900' : l === 'I' ? 'font-style:italic' : '' }, l))), area);
}
function linkDialog(done) {
  const input = h('input', { type: 'text', placeholder: 'https://… or contact.html' });
  const close = v => { m.remove(); if (v !== undefined) done(v); };
  const m = h('div', { class: 'modal' }, h('form', { class: 'modal__box modal__box--small', onsubmit: e => { e.preventDefault(); close(input.value.trim()); } },
    h('div', { class: 'modal__head' }, h('h2', {}, 'Add a link')),
    h('p', { class: 'hint' }, 'Select some words first, then paste the web address here. Leave it empty to remove a link.'), input,
    h('div', { class: 'toolbar-row', style: 'justify-content: flex-end; margin: 16px 0 0' },
      h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Cancel'), h('button', { class: 'btn btn--primary', type: 'submit' }, 'Add link'))));
  document.body.append(m); input.focus();
}

// ---------------------------------------------------------------- reading list
function readingView() {
  const sub = [{ key: 'title', label: 'Book' }, { key: 'author', label: 'Author' }, { key: 'note', label: 'Month or year', placeholder: 'Dec' }];
  const add = { title: '', author: '', note: '' };
  return [
    h('p', { class: 'hint' }, 'The three lists in the reading list section of the home page. Each book in the first list gets a drawn cover automatically.'),
    ...[['comingUp', 'comingUpLabel'], ['lastSeason', 'lastSeasonLabel'], ['favourites', 'favouritesLabel']].map(([k, l]) =>
      h('section', { class: 'card' }, h('div', { class: 'fields' },
        textField(['site', 'readingList', l], 'List heading'),
        listField(['site', 'readingList', k], 'Books', sub, { add, addLabel: 'Add book' })))),
  ];
}

// ---------------------------------------------------------------- photos
function usesOf(id) {
  const out = [];
  const walk = (o, where) => {
    if (Array.isArray(o)) o.forEach((x, i) => walk(x, where));
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'photo' && v === id) out.push(where); else walk(v, where); }
  };
  for (const [k, v] of Object.entries(state.content.site)) walk(v, `${k} page`);
  state.content.posts.forEach(p => { if (p.photo === id) out.push(`post “${p.title}”`); });
  return [...new Set(out)];
}
function photosView() {
  const lib = h('div', { class: 'photos-lib' });
  const draw = () => lib.replaceChildren(...[...state.content.photos].reverse().map(p => {
    const used = usesOf(p.id);
    return h('div', { class: 'photo-card' }, h('img', { src: photoUrl(p.id), alt: '' }), h('div', {},
      h('textarea', { 'aria-label': 'Description', placeholder: 'Describe the photo', oninput: e => { p.alt = e.target.value; changed(); } }, p.alt || ''),
      h('span', { class: 'item__meta' }, p.credit ? `Stand-in photo by ${p.credit}` : 'The club’s own photo'),
      h('span', { class: 'item__meta' }, used.length ? `Used on: ${used.join(', ')}` : 'Not used anywhere yet'),
      !used.length ? h('button', { class: 'btn btn--small btn--danger', type: 'button', style: 'justify-self: start', onclick: async () => {
        if (!(await ask('Remove this photo from the library?', 'It is no longer offered in the photo picker.', 'Remove', true))) return;
        state.content.photos = state.content.photos.filter(x => x !== p); changed(); draw();
      } }, 'Remove') : null));
  }));
  draw();
  return [
    h('p', { class: 'hint' }, 'Every photo the site can use. Upload the club’s own photos here, or straight from any “Change photo” button. Photos are resized for phones automatically.'),
    uploader(() => draw()),
    h('div', { style: 'height: 18px' }), lib,
  ];
}
function uploader(onDone) {
  const input = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: () => go2(input.files) });
  const label = h('span', {}, h('b', {}, 'Upload photos'), h('br'), 'Click here, or drag photos onto this box. JPEG, PNG or HEIC from a phone.');
  const box = h('div', { class: 'drop', role: 'button', tabindex: 0, onclick: () => input.click(), onkeydown: e => e.key === 'Enter' && input.click(),
    ondragover: e => { e.preventDefault(); box.classList.add('over'); }, ondragleave: () => box.classList.remove('over'),
    ondrop: e => { e.preventDefault(); box.classList.remove('over'); go2(e.dataTransfer.files); } }, label, input);
  async function go2(files) {
    for (const f of [...files]) {
      label.textContent = `Uploading ${f.name}…`;
      try { const id = await uploadPhoto(f); onDone(id); toast('Photo uploaded. Press Publish changes when you are ready.'); }
      catch (e) { toast(`${f.name}: ${e.message}`, true); }
    }
    label.replaceChildren(h('b', {}, 'Upload photos'), h('br'), 'Click here, or drag photos onto this box.');
  }
  return box;
}
async function uploadPhoto(file) {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('This file could not be opened as a photo. Try a JPEG or PNG.'); });
  const id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const enc = async w => {
    const scale = Math.min(1, w / bmp.width);
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) });
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.84));
    const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(blob); });
    return { b64, w: c.width, h: c.height };
  };
  const full = bmp.width >= 1280;
  const [s500, s960, sFull] = await Promise.all([enc(500), enc(960), full ? enc(1280) : null]);
  const sizes = { 500: s500.b64, 960: s960.b64, ...(full ? { full: sFull.b64 } : {}) };
  await api('/api/photo', { method: 'POST', body: { id, sizes } });
  const top = full ? sFull : s960;
  state.content.photos.push({ id, width: top.w, height: top.h, full, alt: '', source: 'own', credit: '' });
  changed();
  return id;
}
function pickPhoto(current, done) {
  const close = () => m.remove();
  const grid = h('div', { class: 'grid-photos' });
  const draw = () => grid.replaceChildren(...[...state.content.photos].reverse().map(p =>
    h('button', { type: 'button', 'aria-pressed': p.id === current ? 'true' : 'false', title: p.alt, onclick: () => { close(); done(p.id); } }, h('img', { src: photoUrl(p.id), alt: p.alt }))));
  draw();
  const m = h('div', { class: 'modal', onclick: e => { if (e.target === m) close(); } }, h('div', { class: 'modal__box', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'modal__head' }, h('h2', {}, 'Choose a photo'), h('button', { class: 'btn', type: 'button', onclick: close }, 'Close')),
    uploader(id => { close(); done(id); }), h('div', { style: 'height: 16px' }), grid));
  document.body.append(m);
}

// ---------------------------------------------------------------- preview
const PREVIEW_PAGES = () => [['index.html', 'Home'], ['about.html', 'About'], ['events.html', 'Events'], ['pages.html', 'Pages'], ['contact.html', 'Contact'],
  ...state.content.posts.map(p => [`post-${p.slug}.html`, `Post: ${p.title || 'untitled'}`])];
function openPreview(file = 'index.html', includeDrafts) {
  const c = structuredClone(state.content);
  c.posts = c.posts.map(p => ({ ...p, body: cleanBody(p.body), draft: includeDrafts && `post-${p.slug}.html` === file ? false : p.draft }));
  let pages;
  try { pages = new Map(renderSite(c)); } catch (e) { return toast('The preview could not be drawn: ' + e.message, true); }
  if (!pages.has(file)) file = pages.has(PREVIEW_PAGES().find(([f]) => pages.has(f))?.[0]) ? 'index.html' : 'index.html';
  const frame = h('iframe', { title: 'Preview' });
  const show = f => {
    const html = pages.get(f) || pages.get('index.html');
    frame.srcdoc = html.replace('<head>', `<head><base href="${location.origin}/" target="_self">`);
  };
  const sel = h('select', { onchange: e => show(e.target.value) }, PREVIEW_PAGES().filter(([f]) => pages.has(f)).map(([f, l]) => h('option', { value: f, selected: f === file }, l)));
  frame.addEventListener('load', () => {
    // keep links inside the preview
    const d = frame.contentDocument;
    d?.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href').split('#')[0];
      if (pages.has(href)) { e.preventDefault(); sel.value = href; show(href); }
      else if (href && !href.startsWith('#')) e.preventDefault();
    });
  });
  const seg = h('div', { class: 'seg' },
    h('button', { type: 'button', 'aria-pressed': 'true', onclick: e => { frame.classList.remove('phone'); seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); } }, 'Computer'),
    h('button', { type: 'button', 'aria-pressed': 'false', onclick: e => { frame.classList.add('phone'); seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); } }, 'Phone'));
  const p = h('div', { class: 'preview' },
    h('div', { class: 'preview__bar' }, h('b', {}, 'Preview'), sel, seg,
      h('span', { class: 'preview__note' }, 'Not live yet: this is how the site will look after you publish.'),
      h('button', { class: 'btn', type: 'button', onclick: () => p.remove() }, 'Close preview')),
    h('div', { class: 'preview__frame' }, frame));
  document.body.append(p);
  show(file);
}

// ---------------------------------------------------------------- publish
async function publish() {
  if (!dirty() || state.busy) return;
  state.content.posts.forEach(p => { p.body = cleanBody(p.body); });
  const problems = checkContent(state.content);
  if (problems.length) return toast('Please fix these first:\n' + problems.slice(0, 6).join('\n'), true);
  const summary = describeChanges();
  if (!(await ask('Publish these changes?', `${summary}. The live site updates about a minute after you publish.`, 'Publish'))) return;
  state.busy = true; changed();
  const btn = document.querySelector('[data-publish]');
  btn.textContent = 'Publishing…';
  try {
    const r = await api('/api/content', { method: 'POST', body: { content: state.content, versions: state.versions, summary } });
    state.versions = r.versions;
    state.saved = snapshot();
    toast(r.changed === false ? 'Nothing had changed.' : 'Published. The live site shows it in about a minute.');
  } catch (e) {
    if (e.message !== 'signed out') toast(e.message, true);
  } finally {
    state.busy = false; btn.textContent = 'Publish changes'; changed();
  }
}
function describeChanges() {
  const before = JSON.parse(state.saved), now = state.content;
  const out = [];
  const diff = (a, b, label) => { if (JSON.stringify(a) !== JSON.stringify(b)) out.push(label); };
  const n = (a, b, word) => { const d = b.length - a.length; if (d > 0) out.push(`add ${d} ${word}${d > 1 ? 's' : ''}`); else if (d < 0) out.push(`remove ${-d} ${word}${d < -1 ? 's' : ''}`); else diff(a, b, `update ${word}s`); };
  n(before.events, now.events, 'event');
  n(before.posts, now.posts, 'post');
  n(before.photos, now.photos, 'photo');
  for (const k of Object.keys(now.site)) diff(before.site[k], now.site[k], { common: 'update buttons and footer', club: 'update club details', signup: 'update the welcome email', emails: 'update the email footer', readingList: 'update the reading list' }[k] || `update the ${k} page text`);
  const s = out.join(', ') || 'Update the site';
  return s[0].toUpperCase() + s.slice(1);
}

// ---------------------------------------------------------------- start
async function boot() {
  const r = await api('/api/content');
  state.content = r.content; state.versions = r.versions; state.saved = snapshot();
  render();
}
(async () => {
  try {
    const s = await api('/api/login');
    if (s.signedIn) await boot(); else renderSignIn();
  } catch (e) {
    if (e.message !== 'signed out') $app.replaceChildren(h('div', { class: 'signin' }, h('div', { class: 'signin__card' }, h('h1', {}, 'The admin could not start'), h('p', {}, e.message))));
  }
})();
