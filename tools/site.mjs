// Renders every page of the Lagos Library Club site from the content in content/*.json.
// Pure: no file system, so both tools/build.mjs (on your computer) and the admin site (on Vercel and in the
// browser, for previews) use it. renderSite(content) returns [[file name, html], ...].

const NAME = 'Lagos Library Club';
const MAIN = { label: 'Join the club', href: 'contact.html#join' }; // label is replaced by site.common.joinButton
const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ymd = d => { const [y, m, day] = String(d).split('-').map(Number); return new Date(Date.UTC(y, m - 1, day, 12)); };
// "Sat 26 Dec, 15:00"
export function eventWhen(e) { const d = ymd(e.date); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${e.time ? `, ${e.time}` : ''}`; }
// "28 November 2026"
export const fmtDate = s => { const d = ymd(s); return `${d.getUTCDate()} ${MONTHS_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
export const EVENT_KINDS = { meeting: 'Monthly meeting', circle: 'Reading circle', swap: 'Book swap', author: 'Author evening' };

export function renderSite({ site, events: EVENT_LIST, posts: POSTS_IN, photos }) {
// ---------------------------------------------------------------- photographs
const PHOTOS = Object.fromEntries(photos.map(p => [p.id, p]));
const pid = id => (PHOTOS[id] ? id : photos[0].id);
const FULL = { has: id => !!PHOTOS[pid(id)].full };
const DIM = new Proxy({}, { get: (_, id) => [PHOTOS[pid(id)].width, PHOTOS[pid(id)].height] });
const SRC = id => PHOTOS[pid(id)].source || 'own';
function srcset(id) {
  id = pid(id);
  const s = [`assets/img/photo-${id}-500.jpg 500w`, `assets/img/photo-${id}-960.jpg 960w`];
  if (FULL.has(id)) s.push(`assets/img/photo-${id}.jpg 1280w`);
  return s.join(', ');
}
function best(id) { id = pid(id); return FULL.has(id) ? `assets/img/photo-${id}.jpg` : `assets/img/photo-${id}-960.jpg`; }
function img(id, alt, { sizes = '(max-width: 1023px) 100vw, 50vw', cls = '', extra = '', subject = 'books' } = {}) {
  const [w, h] = DIM[id];
  return `<img${cls ? ` class="${cls}"` : ''} src="${best(id)}" srcset="${srcset(id)}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async" data-source="${SRC(id)}" data-subject="${subject}"${extra}>`;
}
function heroImg(id, alt, pos = '50% 50%') {
  const [w, h] = DIM[id];
  return `<img class="hero__bg" data-phone-fill src="${best(id)}" srcset="${srcset(id)}" sizes="(max-width: 639px) 220vw, 100vw" width="${w}" height="${h}" alt="${esc(alt)}" style="--ly-pos: ${esc(pos)}" fetchpriority="high" decoding="async" data-source="${SRC(id)}" data-subject="books">`;
}
const photo = (ref, opts) => img(ref.photo, ref.alt, opts);
const heroOf = (h, extra = {}) => hero({ photo: h.photo, alt: h.alt, pos: h.pos || '50% 50%', h1: esc(h.title), lead: esc(h.lead), ...extra });
const C = site.club;
const G = site.common;
MAIN.label = esc(G.joinButton);

const ARROW = '<svg class="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path class="m-arrow__stem" d="M1 6h8"/><path class="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5"/></svg>';

// ---------------------------------------------------------------- shared parts
function head({ title, description, moments = [], css = '' }) {
  const mo = moments.length
    ? `<script>document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)</script>
<link rel="modulepreload" href="assets/moments/moments.js">
<link rel="modulepreload" href="assets/moments/lib.js">
${moments.map(m => `<link rel="modulepreload" href="assets/moments/${m}/moment.js">`).join('\n')}`
    : '';
  return `<!doctype html>
<html lang="en" data-type="place" data-radius="soft" data-buttons="solid" data-motion>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="share.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="#fbf7ec">
<!-- <link rel="canonical" href="https://[the club's domain]/"> : add once the domain is known -->
<meta name="site-kind" content="other">
<meta name="page-type" content="place">
<meta name="page-kind" content="place">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400..600&family=Jost:wght@400..600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/system.css">
<link rel="stylesheet" href="assets/ui/cards.css">
<link rel="stylesheet" href="assets/motion/motion.css">
<link rel="stylesheet" href="assets/backgrounds/backgrounds.css">
<link rel="stylesheet" href="assets/layout/layout.css">
<link rel="stylesheet" href="assets/icons/icon.css">
<style>
:root {
  --p-bg: #fbf7ec; --p-surface: #fcefc4; --p-ink: #14261f; --p-muted: #646e65;
  --p-accent: #bc5225; --p-accent-ink: #ffffff; --p-action: #bc5225; --p-action-ink: #ffffff;
  --p-inv-bg: #14261f; --p-inv-surface: #22322b; --p-inv-ink: #fbf7ec; --p-inv-muted: #9ba197;
  --p-inv-accent: #bc5225; --p-inv-accent-ink: #ffffff; --p-inv-action: #bc5225; --p-inv-action-ink: #ffffff;
  --font-display: "EB Garamond", Georgia, serif;
  --font-text: "Jost", system-ui, sans-serif;
  --display-weight: 400;
  --display-tracking: -0.012em;
}
</style>
<style>
  /* the club's five colours: cyan, sun, clay, leaf and gold */
  :root { --c-cyan: #00d9ff; --c-sun: #fcd757; --c-clay: #bc5225; --c-leaf: #1a936f; --c-gold: #ffc800; }
  .logo-mark { width: 24px; height: 24px; flex: none; }
  /* a shorter hero: the photograph, then the words, no empty screen under them */
  main > .hero.hero--place { height: auto; min-height: 0; padding-bottom: 0; --photo: min(440px, 50svh); }
  main > .hero.hero--place > .wrap { height: auto; }
  @media (max-width: 1023px) { main > .hero.hero--place { --photo: min(56vw, 42svh); } }
  @media (max-width: 639px) { main > .hero.hero--place { min-height: 0; --photo: 70vw; } }
  /* sections as tall as their content, with even space between them (the photo-chapters story keeps its scroll length) */
  main > section.section:not(.hero):not([data-moment="photo-chapters"]), footer.closing { height: auto !important; min-height: 0 !important; padding-top: var(--s-9); padding-bottom: 0; }
  main > section.section:not(.hero) > .wrap { height: auto; }
  footer.closing { margin-top: var(--s-9); padding-top: var(--s-9); padding-bottom: var(--s-8); }
  footer.closing > .wrap { grid-template-rows: auto auto; }
  main > section.statement { padding-block: var(--s-9) 0; }
  @media (max-width: 639px) { main > section.section:not(.hero):not([data-moment="photo-chapters"]) { padding-top: var(--s-8); } footer.closing { margin-top: var(--s-8); padding-top: var(--s-8); } }
  /* the brand band (colour-band close): the sun yellow with the club's ink */
  .ground-brand { --p-accent: var(--c-sun); --p-accent-ink: #14261f; }
  .ground-brand { --action: var(--p-action); --action-ink: var(--p-action-ink); }
  .closing__cta { min-width: 0; overflow: clip; }
  .closing .close__word { font-size: clamp(36px, 7.6vw, 112px); line-height: 1; padding-bottom: .08em; }
  @media (max-width: 639px) { .closing .close__word { font-size: clamp(30px, 9.6vw, 44px); } }
  .rows .rows__name small { display: block; font-weight: 400; color: var(--muted); font-size: var(--t-body); }
  /* event kinds: one colour each */
  .kind { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: var(--k); margin-right: var(--s-2); vertical-align: 1px; box-shadow: 0 0 0 1px color-mix(in oklab, var(--ink) 18%, transparent); }
  .kind--meeting { --k: var(--c-leaf); } .kind--swap { --k: var(--c-gold); } .kind--circle { --k: var(--c-cyan); } .kind--author { --k: var(--c-clay); }
  .stripe { display: flex; height: 6px; margin-bottom: var(--s-6); }
  .stripe i { flex: 1; } .stripe i:nth-child(1) { background: var(--c-cyan); } .stripe i:nth-child(2) { background: var(--c-sun); }
  .stripe i:nth-child(3) { background: var(--c-clay); } .stripe i:nth-child(4) { background: var(--c-leaf); } .stripe i:nth-child(5) { background: var(--c-gold); }
${css}
</style>
<script>document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)</script>
<script src="assets/backgrounds/backgrounds.js"></script>
${mo}
</head>`;
}

const PAGES = [['index.html', 'Home'], ['about.html', 'About'], ['events.html', 'Events'], ['pages.html', 'Pages'], ['contact.html', 'Contact']];

function nav(current) {
  const words = PAGES.map(([href, word]) =>
    `      <div class="nav__item"><a class="nav__link" href="${href}"${href === current ? ' aria-current="page"' : ''}>${word}</a></div>`).join('\n');
  return `<header class="nav nav--split">
  <div class="wrap nav__bar">
    <a class="skip-link" href="#top">Skip to content</a>
    <a class="nav__logo" href="index.html"><img class="logo-mark" src="favicon.svg" alt="" width="24" height="24">${NAME}</a>
    <nav class="nav__links" aria-label="Main">
${words}
    </nav>
    <div class="nav__actions">
      <a class="btn btn--primary" href="${MAIN.href}">${MAIN.label}</a>
    </div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
    </button>
  </div>
</header>`;
}

function hero({ photo, alt, pos, h1, lead, href = MAIN.href, label = MAIN.label }) {
  return `  <section class="hero hero--place" data-enter aria-labelledby="hero-h">
    ${heroImg(photo, alt, pos)}
    <div class="wrap"><div class="hero-text">
      <div class="hero__text">
        <h1 id="hero-h">${h1}</h1>
        <p class="hero__lead">${lead}</p>
        <div class="btn-row"><a class="btn btn--primary" href="${href}">${label}${ARROW}</a></div>
      </div>
    </div></div>
  </section>`;
}

const HOURS = `<dl class="hours" data-assumed>${C.meetingTimes.map(t => `<dt>${esc(t.label)}</dt><dd>${esc(t.value)}</dd>`).join('')}</dl>`;

function footer({ closeH = esc(G.footerTitle), closeLead = esc(G.footerLead), closeHref = MAIN.href } = {}) {
  return `<footer class="footer closing footer--visit ground-brand" id="contact" aria-labelledby="close-h">
  <div class="wrap">
    <div class="closing__cta close--word">
      <div class="section-head--split">
        <div><h2 id="close-h">${closeH}</h2><p class="t-lead">${closeLead}</p></div>
        <a class="btn btn--primary" href="${closeHref}">${MAIN.label}${ARROW}</a>
      </div>
      <p class="close__word" aria-hidden="true">${NAME}</p>
    </div>
    <div class="closing__links">
      <div class="stripe" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="grid">
        <div class="span-6 stack-4">
          <address class="footer__address">${esc(C.where)}</address>
          <p>${esc(C.whereNote)}</p>
        </div>
        <div class="span-6 start-7 stack-4">
          <h3>${esc(G.meetingTimesTitle)}</h3>
          ${HOURS}
        </div>
      </div>
      <div class="footer__legal">
        <span>&copy; 2026 ${NAME} &nbsp; ${PAGES.map(([h, w]) => `<a href="${h}">${w}</a>`).join(' &nbsp; ')}</span>
        <a class="credits" href="credits.html">Photographs via Wikimedia Commons</a>
      </div>
    </div>
  </div>
</footer>

<nav class="actionbar" aria-label="Quick actions">
  <a class="btn btn--primary" href="${MAIN.href}">${MAIN.label}</a>
</nav>`;
}

const SCRIPTS = `<script type="module" src="assets/system.js"></script>
<script type="module" src="assets/motion/motion.js"></script>
<script type="module" src="assets/layout/layout.js"></script>`;

function page({ file, current, title, description, moments, css, body, foot }) {
  return `${head({ title, description, moments, css })}
<body>
<!-- type: place (a book club people come to meet at)
     deal: hero place, nav nav-split, close close-word on colour-band, footer footer-visit, rhythm colour-band,
     buttons solid, mark: the club's own five-colour petal, offer composition strip, place composition story,
     type moment name (the close), rooms layout not used
     palette: the club's own colours through start.mjs brand (ground cream, ink #14261f, action clay #bc5225,
     band sun #fcd757; cyan, leaf and gold mark the kinds of event); type: EB Garamond / Jost -->
${nav(current || file)}

<main id="top">
${body}
</main>

${footer(foot)}

${SCRIPTS}
</body>
</html>
`;
}

// ---------------------------------------------------------------- Home
const books = (list, assumed) => `<ul class="rows">
${list.map(b => `            <li><span class="rows__name">${esc(b.title)}<small>${esc(b.author)}</small></span><span class="rows__value"${assumed ? ' data-assumed' : ''}>${esc(b.note)}</span></li>`).join('\n')}
          </ul>`;
const statement = esc(site.home.statement).replace(/\*([^*]+)\*/g, '<strong>$1</strong>');
const home = page({
  file: 'index.html',
  title: esc(site.home.seoTitle),
  description: esc(site.home.seoDescription),
  moments: ['word-highlight'],
  css: `  .strip-row { margin-top: var(--s-8); }
  @media (max-width: 639px) { .strip-row { margin-top: var(--s-6); } .strip-row .pl-photo:nth-child(n+3) { display: none; } }`,
  body: `${heroOf(site.home.hero)}

  <section class="section" id="visit" data-place="visit" aria-labelledby="visit-h">
    <div class="wrap">
      <div class="section-head"><h2 id="visit-h">${esc(site.home.visitTitle)}</h2></div>
      <div class="grid grid--top">
      <div class="visit visit--card span-6">
        <div class="visit__cols">
          <div class="visit__col stack-4">
            <address class="visit__address">${esc(C.homeAddress).replace(/\n/g, '<br>')}</address>
            <a class="link" href="events.html">${esc(site.home.visitLink)}${ARROW}</a>
          </div>
          <div class="visit__col">
            ${HOURS}
          </div>
        </div>
        <ul class="visit__rows">
          <li><span>Cost</span><span data-assumed>${esc(C.cost)}</span></li>
          <li><span>Bring</span><span>${esc(C.bring)}</span></li>
        </ul>
      </div>
      <figure class="pl-photo pl-photo--end span-6 start-7" style="--pl-r: 1.33">${photo(site.home.visitPhoto, { sizes: '(max-width: 1023px) 100vw, 588px' })}</figure>
      </div>
    </div>
  </section>

  <section class="section" id="reading" style="--h: 1; --hm: 2" aria-labelledby="reading-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="reading-h">${esc(site.home.readingTitle)}</h2>
        <p>${esc(site.home.readingIntro)} <a class="link" href="events.html">${esc(site.home.readingLink)}${ARROW}</a></p>
      </div>
      <div class="grid grid--top">
        <div class="span-4">
          <p class="t-label">${esc(site.readingList.comingUpLabel)}</p>
          ${books(site.readingList.comingUp, true)}
        </div>
        <div class="span-4">
          <p class="t-label">${esc(site.readingList.lastSeasonLabel)}</p>
          ${books(site.readingList.lastSeason, true)}
        </div>
        <div class="span-4">
          <p class="t-label">${esc(site.readingList.favouritesLabel)}</p>
          ${books(site.readingList.favourites, false)}
        </div>
      </div>
      <div class="grid strip-row">
        <figure class="pl-photo span-3" style="--pl-r: 1.5">${img('c877', 'The page edges of a tall stack of well-read books', { sizes: '(max-width: 639px) 50vw, 564px' })}</figure>
        <figure class="pl-photo span-3" style="--pl-r: 1.5">${img('d183', 'An open notebook with a pencil across its pages on a dark wooden table', { sizes: '(max-width: 639px) 50vw, 564px' })}</figure>
        <figure class="pl-photo span-3" style="--pl-r: 1.5">${img('c822', 'Two sharpened pencils on a bright yellow ground', { sizes: '(max-width: 639px) 50vw, 564px' })}</figure>
        <figure class="pl-photo span-3" style="--pl-r: 1.5">${img('f61756279', 'A pile of books under a lit reading lamp by a window', { sizes: '(max-width: 639px) 50vw, 564px' })}</figure>
      </div>
    </div>
  </section>

  <section class="section statement" id="promise" data-moment="word-highlight" aria-label="${esc(site.home.statementLabel)}">
    <div class="wrap">
      <p class="t-label">${esc(site.home.statementLabel)}</p>
      <p class="mo-wh__text">${statement}</p>
    </div>
  </section>`,
});

// ---------------------------------------------------------------- About
const A = site.about;
const about = page({
  file: 'about.html',
  title: esc(A.seoTitle),
  description: esc(A.seoDescription),
  moments: ['photo-chapters'],
  css: `  .story p.t-lead { font-size: 20px; line-height: 30px; }`,
  body: `${heroOf(A.hero)}

  <section class="section story" id="story" aria-labelledby="story-h">
    <div class="wrap grid grid--top">
      <div class="span-6 stack-4">
        <h2 id="story-h">${esc(A.storyTitle)}</h2>
${A.story.map(t => `        <p class="t-lead">${esc(t)}</p>`).join('\n')}
        <p><a class="link" href="events.html">${esc(A.storyLink)}${ARROW}</a></p>
      </div>
      <figure class="pl-photo pl-photo--end span-6 start-7" style="--pl-r: 1.33">${photo(A.storyPhoto, { sizes: '(max-width: 1023px) 100vw, 588px' })}</figure>
    </div>
  </section>

  <section class="section" id="month" data-moment="photo-chapters" aria-labelledby="month-h">
    <div class="wrap mo-ph">
      <div class="mo-ph__head"><h2 id="month-h">${esc(A.monthTitle)}</h2><p>${esc(A.monthIntro)}</p></div>
      <ol class="mo-ph__list">
${A.month.map(m => `        <li class="mo-ph__ch">
          <figure class="mo-ph__pic"><img src="${best(m.photo)}" alt="${esc(m.alt)}" width="${DIM[m.photo][0]}" height="${DIM[m.photo][1]}" data-source="${SRC(m.photo)}" data-subject="books"></figure>
          <h3>${esc(m.title)}</h3>
          <p>${esc(m.text)}</p>
        </li>`).join('\n')}
      </ol>
    </div>
  </section>

  <section class="section" id="expect" aria-labelledby="expect-h">
    <div class="wrap grid grid--top">
      <div class="span-6">
        <div class="section-head">
          <h2 id="expect-h">${esc(A.expectTitle)}</h2>
          <p>${esc(A.expectIntro)} <a class="link" href="contact.html#faq">${esc(A.expectLink)}${ARROW}</a></p>
        </div>
        <ul class="rows">
${A.expect.map(x => `          <li><span class="rows__name">${esc(x.title)}<small>${esc(x.text)}</small></span></li>`).join('\n')}
        </ul>
      </div>
      <figure class="pl-photo pl-photo--end span-6 start-7" style="--pl-r: .8">${photo(A.expectPhoto, { sizes: '(max-width: 1023px) 100vw, 588px' })}</figure>
    </div>
  </section>`,
});

// ---------------------------------------------------------------- Events
const EVENTS = [...EVENT_LIST].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
  .map(e => [e.kind, esc(e.title), esc(e.line), eventWhen(e)]);
const PEEK = {
  meeting: ['f203273534', 'Two readers pointing at the pages of an open book together'],
  swap: ['f182426609', 'A stack of books in many colours ready to be swapped'],
  circle: ['f196893635', 'Hands holding an open book while notes are written in a notebook'],
  author: ['d183', 'An open notebook with a pencil across its pages'],
};
const E = site.events;
const events = page({
  file: 'events.html',
  title: esc(E.seoTitle),
  description: esc(E.seoDescription),
  moments: [],
  css: `  #upcoming .rows li { cursor: default; }
  #upcoming .grid.fill { flex: none; }
  @media (max-width: 1023px) { #upcoming .grid.fill > .frame--fill { flex: none; height: auto; aspect-ratio: 4 / 3; } }
  .kinds { display: grid; gap: var(--s-6); }
  .kinds h3 { font: 500 20px/28px var(--font-text); margin: 0 0 var(--s-2); }
  .kinds p { margin: 0; }
  .kinds .bar { height: 6px; background: var(--k); margin-bottom: var(--s-5); }`,
  body: `${heroOf(E.hero, { href: '#upcoming', label: esc(E.heroButton) })}

  <section class="section" id="upcoming" aria-labelledby="upcoming-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="upcoming-h">${esc(E.upcomingTitle)}</h2>
        <p>${esc(E.intro)} <a class="link" href="${MAIN.href}">${esc(E.joinLink)}${ARROW}</a></p>
      </div>
      <div class="grid grid--top fill" data-peek>
        <ul class="rows span-6">
${EVENTS.map(([k, name, line, when]) => `          <li data-peek-to="${k}" tabindex="0"><span class="rows__name"><span class="kind kind--${k}" aria-hidden="true"></span>${name}<small>${line}</small></span><span class="rows__value" data-assumed>${when}</span></li>`).join('\n')}
        </ul>
        <div class="frame frame--photo frame--fill span-6 start-7">
${Object.entries(PEEK).map(([k, [id, alt]], i) => `          ${img(id, alt, { cls: 'frame__img', sizes: '(max-width: 1023px) 100vw, 588px', extra: ` data-peek-for="${k}"${i ? ' hidden' : ''}` })}`).join('\n')}
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="kinds" aria-labelledby="kinds-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="kinds-h">${esc(E.kindsTitle)}</h2>
        <p>${esc(E.kindsIntro)}</p>
      </div>
      <div class="grid kinds">
${[['meeting', 'leaf'], ['circle', 'cyan'], ['swap', 'gold'], ['author', 'clay']].map(([k, c]) => `        <div class="span-3" style="--k: var(--c-${c})"><div class="bar"></div><h3>${esc(E.kinds[k].name)}</h3><p>${esc(E.kinds[k].text)}</p></div>`).join('\n')}
      </div>
    </div>
  </section>`,
});

// ---------------------------------------------------------------- Contact
const K = site.contact;
const contact = page({
  file: 'contact.html',
  title: esc(K.seoTitle),
  description: esc(K.seoDescription),
  moments: ['picture-develops'],
  css: `  .join-form { background: var(--g-alt); padding: var(--s-7); }
  .join-form .form { display: grid; grid-template-columns: 1fr; gap: var(--s-5); }
  .join-form .form > * { grid-column: 1 / -1; }
  .develop { margin: 0; overflow: hidden; height: min(620px, var(--ly-fit, 620px)); }
  .develop > img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .field textarea { width: 100%; min-height: 120px; font: inherit; font-size: 16px; padding: 12px 14px; border: 1px solid var(--line-strong); border-radius: var(--r-sm); background: var(--bg); color: var(--ink); }
  @media (max-width: 1023px) { .develop { height: auto; aspect-ratio: 4 / 3; margin-top: var(--s-7); } }
  @media (max-width: 639px) { .join-form { padding: var(--s-5); } }`,
  body: `${heroOf(site.contact.hero, { href: '#join' })}

  <section class="section" id="join" aria-labelledby="join-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="join-h">${esc(K.joinTitle)}</h2>
        <p>${esc(K.joinIntro)}</p>
      </div>
      <div class="grid grid--top">
        <div class="join-form span-6">
          <form class="form" action="mailto:${esc(C.contactEmail)}" method="post" enctype="text/plain" data-endpoint="/api/join" data-sent="${esc(K.formSent)}" data-failed="Not sent: the connection failed. Your words are still here. Try again, or write to ${esc(C.contactEmail)}." novalidate>
            <div style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden" aria-hidden="true"><label for="f-website">Leave this empty</label><input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
            <div class="field"><label for="f-name">${esc(K.formName)}</label>
              <input id="f-name" name="name" type="text" autocomplete="name" required aria-describedby="f-name-err">
              <p class="field__error" id="f-name-err" hidden>Write the name we should greet you by.</p></div>
            <div class="field"><label for="f-email">${esc(K.formEmail)}</label>
              <input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="f-email-err">
              <p class="field__error" id="f-email-err" hidden>Write an email address with an @, like name@example.com.</p></div>
            <div class="field"><label for="f-reads">${esc(K.formBook)}</label>
              <input id="f-reads" name="book" type="text" autocomplete="off" aria-describedby="f-reads-err">
              <p class="field__error" id="f-reads-err" hidden>Write a title, or leave this empty.</p></div>
            <div class="field"><label for="f-msg">${esc(K.formMessage)}</label>
              <textarea id="f-msg" name="message" aria-describedby="f-msg-err"></textarea>
              <p class="field__error" id="f-msg-err" hidden>Write a short message, or leave this empty.</p></div>
            <div class="btn-row"><button class="btn btn--primary" type="submit">${esc(K.formButton)}</button></div>
            <p class="form__status" role="status" data-form-status></p>
          </form>
        </div>
        <figure class="develop span-6 start-7" data-moment="picture-develops">${photo(site.contact.formPhoto, { sizes: '(max-width: 1023px) 100vw, 588px' })}</figure>
      </div>
    </div>
  </section>

  <section class="section" id="faq" aria-labelledby="faq-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="faq-h">${esc(K.faqTitle)}</h2>
        <p>${esc(K.faqIntro)} <a class="link" href="#join">${esc(K.faqLink)}${ARROW}</a></p>
      </div>
      <div class="faq">
${site.contact.faq.map(f => `        <div class="faq__item"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`).join('\n')}
      </div>
    </div>
  </section>`,
  foot: { closeH: esc(K.footerTitle), closeLead: esc(K.footerLead), closeHref: '#join' },
});

// ---------------------------------------------------------------- Blog
// Every post lives in content/posts.json (edited in the admin site). Each gets its own page, post-<slug>.html.
// Newest first.
const POSTS = [...POSTS_IN].filter(p => !p.draft).sort((a, b) => b.date.localeCompare(a.date))
  .map(p => ({ ...p, title: esc(p.title), excerpt: esc(p.excerpt), tag: esc(p.tag), author: esc(p.author) }));
const postCard = (p, sizes = '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 384px') => `<a class="post-card" href="post-${p.slug}.html">
            <figure class="pl-photo" style="--pl-r: 1.33">${img(p.photo, p.alt, { sizes })}</figure>
            <p class="post-card__meta"><time datetime="${p.date}">${fmtDate(p.date)}</time> · ${p.tag}</p>
            <h3 class="post-card__title">${p.title}</h3>
            <p class="post-card__excerpt">${p.excerpt}</p>
            <span class="link">${esc(site.pages.readPost)}${ARROW}</span>
          </a>`;
const BLOG_CSS = `  .post-card { display: flex; flex-direction: column; gap: var(--s-3); color: inherit; text-decoration: none; }
  .post-card .pl-photo { margin: 0 0 var(--s-3); overflow: hidden; }
  .post-card .pl-photo img { transition: transform .5s cubic-bezier(.2,.7,.2,1); }
  .post-card:hover .pl-photo img { transform: scale(1.03); }
  .post-card__meta { margin: 0; font-size: var(--t-small); color: var(--muted); }
  .post-card__title { margin: 0; font: var(--display-weight) 28px/1.15 var(--font-display); letter-spacing: var(--display-tracking); }
  .post-card__excerpt { margin: 0; color: var(--muted); }
  .post-card .link { align-self: flex-start; margin-top: var(--s-2); }
  .post-grid { row-gap: var(--s-8); }
  .post-card.post-feature { display: grid; align-items: center; }
  .post-feature .pl-photo { margin: 0; }
  .post-feature .post-card__title { font-size: clamp(32px, 3vw, 44px); }
  @media (max-width: 639px) { .post-grid { row-gap: var(--s-7); } }`;
const [lead, ...rest] = POSTS;
const P = site.pages;
const blog = page({
  file: 'pages.html',
  title: esc(P.seoTitle),
  description: esc(P.seoDescription),
  moments: [],
  css: BLOG_CSS,
  body: `${heroOf(P.hero, { href: '#posts', label: esc(P.heroButton) })}

  <section class="section" id="posts" aria-labelledby="posts-h">
    <div class="wrap">
      <div class="section-head"><h2 id="posts-h">${esc(P.postsTitle)}</h2><p>${esc(P.postsIntro).replace('{count}', POSTS.length)}</p></div>
      <a class="post-card post-feature grid" href="post-${lead.slug}.html">
        <figure class="pl-photo span-7" style="--pl-r: 1.5">${img(lead.photo, lead.alt, { sizes: '(max-width: 1023px) 100vw, 690px' })}</figure>
        <div class="span-5 stack-4">
          <p class="post-card__meta"><time datetime="${lead.date}">${fmtDate(lead.date)}</time> · ${lead.tag}</p>
          <h3 class="post-card__title">${lead.title}</h3>
          <p class="post-card__excerpt">${lead.excerpt}</p>
          <span class="link">${esc(site.pages.readPost)}${ARROW}</span>
        </div>
      </a>
      <div class="grid post-grid" style="margin-top: var(--s-9)">
${rest.map(p => `        <div class="span-4">${postCard(p)}</div>`).join('\n')}
      </div>
    </div>
  </section>`,
});

const postPages = POSTS.map((p, i) => {
  const others = POSTS.filter(o => o !== p).slice(0, 3);
  return [`post-${p.slug}.html`, page({
    file: `post-${p.slug}.html`,
    current: 'pages.html',
    title: `${p.title}: ${NAME} Pages`,
    description: p.excerpt,
    moments: [],
    css: BLOG_CSS + `
  .article { max-width: 680px; }
  .article > * + * { margin-top: var(--s-5); }
  .article p { font-size: 19px; line-height: 1.7; }
  .article h2 { font-size: var(--t-h3, 28px); margin-top: var(--s-8); }
  .article ul { padding-left: 1.2em; } .article li { font-size: 19px; line-height: 1.7; margin-top: var(--s-2); }
  .article blockquote { margin: var(--s-7) 0; padding-left: var(--s-5); border-left: 4px solid var(--c-leaf); font: var(--display-weight) 26px/1.35 var(--font-display); }
  .article__meta { color: var(--muted); font-size: var(--t-small); }`,
    body: `${hero({ photo: p.photo, alt: p.alt, pos: p.pos || '50% 50%', h1: p.title, lead: p.excerpt, href: '#post', label: esc(P.readPost) })}

  <section class="section" id="post" aria-label="${p.title}">
    <div class="wrap">
      <article class="article">
        <p class="article__meta"><time datetime="${p.date}">${fmtDate(p.date)}</time> · ${p.tag} · by ${p.author}</p>
${p.body.trim().split('\n').map(l => '        ' + l.trim()).join('\n')}
        <p><a class="link" href="pages.html">${esc(P.backToPosts)}${ARROW}</a></p>
      </article>
    </div>
  </section>

  <section class="section" id="more" aria-labelledby="more-h">
    <div class="wrap">
      <div class="section-head"><h2 id="more-h">${esc(P.moreTitle)}</h2></div>
      <div class="grid post-grid">
${others.map(o => `        <div class="span-4">${postCard(o)}</div>`).join('\n')}
      </div>
    </div>
  </section>`,
  })];
});

return [['index.html', home], ['about.html', about], ['events.html', events], ['pages.html', blog], ['contact.html', contact], ...postPages];
}
