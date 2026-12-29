// Renders every page of the Lagos Library Club site from the content in content/*.json.
// Pure: no file system, so both tools/build.mjs (on your computer) and the admin site (on Vercel and in the
// browser, for previews) use it. renderSite(content) returns [[file name, contents], ...]: the pages, plus
// sitemap.xml and robots.txt for search engines.

const NAME = 'Lagos Library Club';
const MAIN = { label: 'Join the club', href: 'contact.html#join' }; // label is replaced by site.common.joinButton
const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ymd = d => { const [y, m, day] = String(d).split('-').map(Number); return new Date(Date.UTC(y, m - 1, day, 12)); };
// "15:00" is shown as "3:00 PM"
export function clock(t) { const m = /^(\d{2}):(\d{2})$/.exec(t || ''); return m ? `${m[1] % 12 || 12}:${m[2]}\u00a0${m[1] < 12 ? 'AM' : 'PM'}` : t || ''; }
// "Sat 26 Dec, 3:00 PM"
export function eventWhen(e) { const d = ymd(e.date); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${e.time ? `, ${clock(e.time)}` : ''}`; }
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
function img(id, alt, { sizes = '(max-width: 899px) 100vw, 50vw', cls = '', eager = false } = {}) {
  id = pid(id);
  const [w, h] = DIM[id];
  return `<img${cls ? ` class="${cls}"` : ''} src="${best(id)}" srcset="${srcset(id)}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
const photo = (ref, opts) => img(ref.photo, ref.alt, opts);
const paras = (text, cls = '') => String(text ?? '').split(/\n\s*\n/).filter(t => t.trim()).map(t => `<p${cls ? ` class="${cls}"` : ''}>${esc(t.trim()).replace(/\n/g, '<br>')}</p>`).join('\n');
const C = site.club;
const G = site.common;
MAIN.label = esc(G.joinButton);
const URL_BASE = 'https://www.lagoslibraryclub.com/';

// ---------------------------------------------------------------- shared parts
const PAGES = [['index.html', 'Home'], ['about.html', 'About'], ['events.html', 'Events'], ['pages.html', 'Pages'], ['contact.html', 'Contact']];

// What search engines read about the club: https://developers.google.com/search/docs/appearance/structured-data
const pageUrl = file => URL_BASE + (file === 'index.html' ? '' : file);
const CLUB = { '@type': 'Organization', '@id': `${URL_BASE}#club`, name: NAME, url: URL_BASE, logo: `${URL_BASE}icon-512.png`, image: `${URL_BASE}share.jpg`, description: site.home.seoDescription, email: C.contactEmail };
const CLUB_REF = { '@type': 'Organization', '@id': CLUB['@id'], name: NAME, url: URL_BASE };
const jsonLd = items => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': items }).replace(/</g, '\\u003c')}</script>`;
const SHARE = { src: 'share.jpg', width: 1200, height: 630, alt: `${NAME}: a yellow Lagos danfo carrying books on its roof` };

function head({ file, title, description, preload = '', type = 'website', image = SHARE, published, data }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${pageUrl(file)}">
<meta property="og:site_name" content="${NAME}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${pageUrl(file)}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${URL_BASE}${image.src}">
<meta property="og:image:width" content="${image.width}">
<meta property="og:image:height" content="${image.height}">
<meta property="og:image:alt" content="${esc(image.alt)}">
${published ? `<meta property="article:published_time" content="${published}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="theme-color" content="#7d1a33">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Display:wdth,wght@75,600&family=Hanken+Grotesk:wght@400..900&display=swap" rel="stylesheet">
${data ? `${jsonLd(data)}\n` : ''}${preload}<script>document.documentElement.classList.add('js')</script>
<link rel="stylesheet" href="assets/site.css">
<script type="module" src="assets/site.js"></script>
</head>`;
}

function nav(current) {
  const links = PAGES.map(([href, word]) => `<a href="${href}"${href === current ? ' aria-current="page"' : ''}>${word}</a>`).join('\n      ');
  return `<a class="skip" href="#top">Skip to content</a>
<header class="nav">
  <div class="wrap nav__bar">
    <a class="nav__logo" href="index.html"><img src="favicon.svg" alt="" width="34" height="34"><span translate="no">${NAME}</span></a>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
    <nav class="nav__links" id="menu" aria-label="Main">
      ${links}
      <a class="btn btn--line" href="${MAIN.href}">${MAIN.label}</a>
    </nav>
  </div>
</header>`;
}

// The moving strip under the header. Its words come from the club details, so the admin keeps them current.
function ticker() {
  const items = [C.cost, ...C.meetingTimes.map(t => `${t.label}: ${t.value}`), C.bring && `Bring: ${C.bring}`].filter(Boolean).map(esc);
  const run = items.map(t => `<li>${t}</li>`).join('');
  return `<div class="ticker">
  <div class="ticker__track"><ul>${run}</ul>${`<ul aria-hidden="true">${run}</ul>`.repeat(7)}</div>
  <button class="ticker__pause" type="button" aria-pressed="false" aria-label="Pause the moving text"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path class="i-pause" d="M2 1h3v10H2zM7 1h3v10H7z"/><path class="i-play" d="M2.5 1 11 6l-8.5 5z"/></svg></button>
</div>`;
}

const CLOTH = '<div class="cloth" aria-hidden="true"></div>';

// Every page but Home opens the same way: big lettering on paper, then a photograph lying across the adire cloth.
function hero({ photo: id, alt, pos = '50% 50%', title, lead, href = MAIN.href, label = MAIN.label }) {
  return `<section class="hero" aria-labelledby="hero-h">
  <div class="wrap hero__text">
    <h1 id="hero-h">${title}</h1>
    <div class="lead">${lead}</div>
    <a class="btn" href="${href}">${label}</a>
  </div>
  <div class="hero__cloth"><div class="wrap"><figure class="pic pic--wide" style="--pos: ${esc(pos)}">${img(id, alt, { sizes: '(max-width: 1180px) 100vw, 1120px', eager: true })}</figure></div></div>
</section>`;
}
const heroOf = (h, extra = {}) => hero({ photo: h.photo, alt: h.alt, pos: h.pos, title: esc(h.title), lead: paras(h.lead), ...extra });

const HOURS = `<dl class="hours">${C.meetingTimes.map(t => `<div><dt>${esc(t.label)}</dt><dd>${esc(t.value)}</dd></div>`).join('')}</dl>`;

function footer({ closeH = esc(G.footerTitle), closeLead = esc(G.footerLead), closeHref = MAIN.href } = {}) {
  return `<footer class="footer">
  ${CLOTH}
  <div class="wrap">
    <div class="footer__cta">
      <h2>${closeH}</h2>
      <p>${closeLead}</p>
      <a class="btn btn--sun" href="${closeHref}">${MAIN.label}</a>
    </div>
    <div class="footer__cols">
      <div><h3>${esc(C.where)}</h3><p>${esc(C.whereNote)}</p></div>
      <div><h3>${esc(G.meetingTimesTitle)}</h3>${HOURS}</div>
      <nav aria-label="Footer">${PAGES.map(([h, w]) => `<a href="${h}">${w}</a>`).join('')}</nav>
    </div>
    <p class="footer__word" aria-hidden="true" translate="no">${NAME}</p>
    <p class="footer__legal"><span>&copy; 2026 ${NAME}</span></p>
  </div>
</footer>`;
}

function page({ file, current, body, foot, ...meta }) {
  return `${head({ file, ...meta })}
<body>
${nav(current || file)}
${ticker()}
<main id="top">
${body}
</main>
${footer(foot)}
</body>
</html>
`;
}

// ---------------------------------------------------------------- Home
// Book covers are drawn here, not photographed: a cloth pattern and the title, so any book the editor adds gets one.
const COVERS = [
  ['#df4327', '#fdb515', '#14261f', p => [92, 74, 56, 38, 20].map((r, i) => `<circle cx="100" cy="92" r="${r}" fill="${p[i % 2 ? 0 : 1]}"/>`).join('') + `<circle cx="100" cy="92" r="8" fill="${p[2]}"/>`],
  ['#0b5a3c', '#f08a9b', '#fdf1cf', p => [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M-10 ${22 + i * 28}l22-20 22 20 22-20 22 20 22-20 22 20 22-20 22 20 22-20 22 20" fill="none" stroke="${p[i % 2 ? 2 : 1]}" stroke-width="10"/>`).join('')],
  ['#fdb515', '#232c78', '#df4327', p => [0, 1, 2].flatMap(y => [0, 1, 2].map(x => `<g transform="translate(${34 + x * 66} ${34 + y * 62})"><path d="M-30 0Q0-30 30 0Q0 30-30 0Z" fill="${p[1]}"/><circle r="9" fill="${p[(x + y) % 2 ? 2 : 0]}"/></g>`)).join('')],
  ['#232c78', '#8fcbd0', '#fdb515', p => [0, 1, 2, 3].flatMap(y => [0, 1, 2, 3].map(x => `<path d="M${x * 50} ${y * 48 + 46}l25-42 25 42z" fill="${p[(x + y) % 2 ? 1 : 2]}"/>`)).join('')],
];
const cover = (b, i) => { const [bg, a, c, art] = COVERS[i % COVERS.length]; return `<li class="book">
          <div class="book__cover" style="--bg: ${bg}"><svg viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art([bg, a, c])}</svg>
            <h4>${esc(b.title)}</h4><p>${esc(b.author)}</p></div>
          <span class="book__note">${esc(b.note)}</span>
        </li>`; };
const books = list => `<ul class="rows">
${list.map(b => `          <li><span><b>${esc(b.title)}</b>${esc(b.author)}</span><span class="rows__note">${esc(b.note)}</span></li>`).join('\n')}
        </ul>`;
const statement = esc(site.home.statement).replace(/\*([^*]+)\*/g, '<strong>$1</strong>');
const RL = site.readingList;
const H = site.home;
const layer = (name, alt) => `<picture class="poster__${name}"><source media="(max-width: 699px)" srcset="assets/art/${name}-phone.webp" width="960" height="792"><img src="assets/art/${name}.webp" width="2000" height="825" alt="${alt}" fetchpriority="high"></picture>`;
const home = page({
  file: 'index.html',
  title: esc(H.seoTitle),
  description: esc(H.seoDescription),
  data: [{ '@type': 'WebSite', '@id': `${URL_BASE}#site`, name: NAME, alternateName: 'lagoslibraryclub.com', url: URL_BASE, inLanguage: 'en', publisher: { '@id': CLUB['@id'] } }, CLUB],
  body: `<section class="poster" aria-label="${NAME}">
  <p class="poster__name" aria-hidden="true" translate="no">${NAME.split(' ').map(w => `<span>${w}</span>`).join(' ')}</p>
  <div class="poster__art">
    ${layer('scene', 'Illustration: a yellow Lagos danfo full of readers, with a library of books tied to its roof, crosses the lagoon in front of a red sun')}
    ${layer('bus', '')}
  </div>
</section>

<section class="band intro" aria-labelledby="hero-h">
  <div class="wrap split">
    <div class="stack">
      <h1 id="hero-h">${esc(H.hero.title)}</h1>
      <div class="lead">${paras(H.hero.lead)}</div>
      <a class="btn" href="${MAIN.href}">${MAIN.label}</a>
    </div>
    <figure class="pic pic--tilt" style="--r: 4 / 5; --pos: ${esc(H.hero.pos || '50% 50%')}">${photo(H.hero)}</figure>
  </div>
</section>

<section class="band band--tight" id="visit" aria-labelledby="visit-h">
  <div class="wrap card visit">
    <figure class="pic" style="--r: 4 / 3">${photo(H.visitPhoto)}</figure>
    <div class="stack">
      <h2 id="visit-h">${esc(H.visitTitle)}</h2>
      ${HOURS}
      <address>${esc(C.homeAddress).replace(/\n/g, '<br>')}</address>
      <dl class="facts"><div><dt>Cost</dt><dd>${esc(C.cost)}</dd></div><div><dt>Bring</dt><dd>${esc(C.bring)}</dd></div></dl>
      <a class="btn" href="events.html">${esc(H.visitLink)}</a>
    </div>
  </div>
</section>

<section class="band adire" id="reading" aria-labelledby="reading-h">
  <div class="wrap">
    <div class="head">
      <h2 id="reading-h">${esc(H.readingTitle)}</h2>
      <p>${esc(H.readingIntro)} <a href="events.html">${esc(H.readingLink)}</a></p>
    </div>
    <h3 class="center">${esc(RL.comingUpLabel)}</h3>
    <ul class="books">
        ${RL.comingUp.map(cover).join('\n        ')}
    </ul>
    <div class="split split--top lists">
      <div><h3>${esc(RL.lastSeasonLabel)}</h3>
        ${books(RL.lastSeason)}</div>
      <div><h3>${esc(RL.favouritesLabel)}</h3>
        ${books(RL.favourites)}</div>
    </div>
  </div>
</section>

<section class="band danfo" aria-label="${esc(H.statementLabel)}">
  <div class="wrap">
    <h2>${esc(H.statementLabel)}</h2>
    <p class="statement">${statement}</p>
  </div>
</section>

<div class="band shelf"><div class="wrap">
  ${[['c877', 'The page edges of a tall stack of well-read books'], ['d183', 'An open notebook with a pencil across its pages on a dark wooden table'], ['c822', 'Two sharpened pencils on a bright yellow ground'], ['f61756279', 'A pile of books under a lit reading lamp by a window']].map(([id, alt]) => `<figure class="pic" style="--r: 1; --pos: ${id === 'c822' ? '0' : '50%'} 50%">${img(pid(id), alt, { sizes: '(max-width: 699px) 50vw, 270px' })}</figure>`).join('\n  ')}
</div></div>`,
});

// ---------------------------------------------------------------- About
const A = site.about;
const about = page({
  file: 'about.html',
  title: esc(A.seoTitle),
  description: esc(A.seoDescription),
  body: `${heroOf(A.hero)}

<section class="band" id="story" aria-labelledby="story-h">
  <div class="wrap split">
    <div class="stack">
      <h2 id="story-h">${esc(A.storyTitle)}</h2>
      <div class="lead">${A.story.map(t => `<p>${esc(t)}</p>`).join('\n')}</div>
      <a class="btn" href="events.html">${esc(A.storyLink)}</a>
    </div>
    <figure class="pic pic--tilt pic--left" style="--r: 1">${photo(A.storyPhoto)}</figure>
  </div>
</section>

<section class="band danfo" id="month" aria-labelledby="month-h">
  <div class="wrap">
    <div class="head"><h2 id="month-h">${esc(A.monthTitle)}</h2><p>${esc(A.monthIntro)}</p></div>
    <ol class="cards">
${A.month.map(m => `      <li><figure class="pic" style="--r: 4 / 3">${photo(m, { sizes: '(max-width: 899px) 100vw, 370px' })}</figure><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p></li>`).join('\n')}
    </ol>
  </div>
</section>

<section class="band" id="expect" aria-labelledby="expect-h">
  <div class="wrap split">
    <figure class="pic pic--tilt" style="--r: 4 / 5">${photo(A.expectPhoto)}</figure>
    <div class="stack">
      <h2 id="expect-h">${esc(A.expectTitle)}</h2>
      <p class="lead">${esc(A.expectIntro)}</p>
      <ul class="points">
${A.expect.map(x => `        <li><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></li>`).join('\n')}
      </ul>
      <p><a href="contact.html#faq">${esc(A.expectLink)}</a></p>
      <p class="small"><a href="credits.html">Photo credits</a></p>
    </div>
  </div>
</section>`,
});

// ---------------------------------------------------------------- Events
const E = site.events;
const EVENTS = [...EVENT_LIST].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
// Each date is a stamp, like the date-due slip in a library book; its colour is the kind of event.
const eventRow = e => { const d = ymd(e.date); return `      <li class="event kind--${esc(e.kind)}">
        <time class="stamp" datetime="${esc(e.date)}${e.time ? `T${esc(e.time)}` : ''}"><span>${DAYS[d.getUTCDay()]}</span><b>${d.getUTCDate()}</b><span>${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}</span></time>
        <div><h3>${esc(e.title)}</h3><p>${esc(e.line)}</p></div>
        <p class="event__meta">${e.time ? `<b>${esc(clock(e.time))}</b>` : ''}<span class="tag">${esc(E.kinds[e.kind]?.name || EVENT_KINDS[e.kind])}</span></p>
      </li>`; };
const events = page({
  file: 'events.html',
  title: esc(E.seoTitle),
  description: esc(E.seoDescription),
  body: `${heroOf(E.hero, { href: '#upcoming', label: esc(E.heroButton) })}

<section class="band" id="upcoming" aria-labelledby="upcoming-h">
  <div class="wrap wrap--mid">
    <div class="head">
      <h2 id="upcoming-h">${esc(E.upcomingTitle)}</h2>
      <p>${esc(E.intro)} <a href="${MAIN.href}">${esc(E.joinLink)}</a></p>
    </div>
    <ul class="events">
${EVENTS.map(eventRow).join('\n')}
    </ul>
  </div>
</section>

<section class="band adire" id="kinds" aria-labelledby="kinds-h">
  <div class="wrap">
    <div class="head"><h2 id="kinds-h">${esc(E.kindsTitle)}</h2><p>${esc(E.kindsIntro)}</p></div>
    <ul class="kinds">
${['meeting', 'circle', 'swap', 'author'].map(k => `      <li class="kind--${k}"><h3>${esc(E.kinds[k].name)}</h3><p>${esc(E.kinds[k].text)}</p></li>`).join('\n')}
    </ul>
  </div>
</section>`,
});

// ---------------------------------------------------------------- Contact
const K = site.contact;
const field = (id, name, label, err, attrs = '', tag = 'input') => `<div class="field"><label for="${id}">${esc(label)}</label>
          <${tag} id="${id}" name="${name}" aria-describedby="${id}-err"${attrs}>${tag === 'textarea' ? '</textarea>' : ''}
          <p class="field__error" id="${id}-err" hidden>${err}</p></div>`;
const contact = page({
  file: 'contact.html',
  title: esc(K.seoTitle),
  description: esc(K.seoDescription),
  body: `${heroOf(K.hero, { href: '#join' })}

<section class="band" id="join" aria-labelledby="join-h">
  <div class="wrap">
    <div class="head"><h2 id="join-h">${esc(K.joinTitle)}</h2><p>${esc(K.joinIntro)}</p></div>
    <div class="card join">
      <form action="mailto:${esc(C.contactEmail)}" method="post" enctype="text/plain" data-endpoint="/api/join" data-sent="${esc(K.formSent)}" data-failed="Not sent: the connection failed. Your words are still here. Try again, or write to ${esc(C.contactEmail)}.">
        <div class="trap" aria-hidden="true"><label for="f-website">Leave this empty</label><input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
        ${field('f-name', 'name', K.formName, 'Write the name we should greet you by.', ' type="text" autocomplete="name" required')}
        ${field('f-email', 'email', K.formEmail, 'Write an email address with an @, like name@example.com.', ' type="email" autocomplete="email" inputmode="email" spellcheck="false" required')}
        ${field('f-reads', 'book', K.formBook, 'Write a title, or leave this empty.', ' type="text" autocomplete="off"')}
        ${field('f-msg', 'message', K.formMessage, 'Write a short message, or leave this empty.', ' rows="4"', 'textarea')}
        <button class="btn" type="submit">${esc(K.formButton)}</button>
        <p class="form__status" role="status"></p>
      </form>
      <figure class="pic">${photo(K.formPhoto)}</figure>
    </div>
  </div>
</section>

<section class="band danfo" id="faq" aria-labelledby="faq-h">
  <div class="wrap">
    <div class="head"><h2 id="faq-h">${esc(K.faqTitle)}</h2><p>${esc(K.faqIntro)} <a href="#join">${esc(K.faqLink)}</a></p></div>
    <div class="faq">
${K.faq.map(f => `      <div><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`).join('\n')}
    </div>
  </div>
</section>`,
  foot: { closeH: esc(K.footerTitle), closeLead: esc(K.footerLead), closeHref: '#join' },
});

// ---------------------------------------------------------------- Pages (the blog)
// Every post lives in content/posts.json (edited in the admin site). Each gets its own page, post-<slug>.html.
// Newest first.
const POSTS = [...POSTS_IN].filter(p => !p.draft).sort((a, b) => b.date.localeCompare(a.date))
  .map(p => ({ ...p, title: esc(p.title), excerpt: esc(p.excerpt), tag: esc(p.tag), author: esc(p.author) }));
const P = site.pages;
const postCard = (p, feature) => `<li class="post${feature ? ' post--feature' : ''}">
        <figure class="pic" style="--r: 4 / 3; --pos: ${esc(p.pos || '50% 50%')}">${img(p.photo, p.alt, { sizes: feature ? '(max-width: 899px) 100vw, 640px' : '(max-width: 899px) 100vw, 370px' })}</figure>
        <div><p class="post__meta"><span class="tag">${p.tag}</span><time datetime="${p.date}">${fmtDate(p.date)}</time></p>
          <h3><a href="post-${p.slug}.html">${p.title}</a></h3>
          <p>${p.excerpt}</p></div>
      </li>`;
const blog = page({
  file: 'pages.html',
  title: esc(P.seoTitle),
  description: esc(P.seoDescription),
  body: `${heroOf(P.hero, { href: '#posts', label: esc(P.heroButton) })}

<section class="band" id="posts" aria-labelledby="posts-h">
  <div class="wrap">
    <div class="head"><h2 id="posts-h">${esc(P.postsTitle)}</h2><p>${esc(P.postsIntro).replace('{count}', POSTS.length)}</p></div>
    <ul class="posts">
      ${POSTS.map((p, i) => postCard(p, i === 0)).join('\n      ')}
    </ul>
  </div>
</section>`,
});

// POSTS holds text already escaped for HTML; the data for search engines needs the plain words.
const postData = ({ slug }) => {
  const p = POSTS_IN.find(x => x.slug === slug);
  const url = pageUrl(`post-${slug}.html`);
  const byClub = !p.author || /^the club$/i.test(p.author.trim());
  return [
    { '@type': 'BlogPosting', headline: p.title, description: p.excerpt, image: URL_BASE + best(p.photo), datePublished: p.date, author: byClub ? CLUB_REF : { '@type': 'Person', name: p.author }, publisher: CLUB_REF, mainEntityOfPage: url, inLanguage: 'en' },
    { '@type': 'BreadcrumbList', itemListElement: [['Home', pageUrl('index.html')], ['Pages', pageUrl('pages.html')], [p.title, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
  ];
};

const postPages = POSTS.map(p => {
  const others = POSTS.filter(o => o !== p).slice(0, 3);
  return [`post-${p.slug}.html`, page({
    file: `post-${p.slug}.html`,
    current: 'pages.html',
    title: `${p.title}: ${NAME} Pages`,
    description: p.excerpt,
    type: 'article',
    published: p.date,
    image: { src: best(p.photo), width: DIM[pid(p.photo)][0], height: DIM[pid(p.photo)][1], alt: p.alt },
    data: postData(p),
    body: `${hero({ photo: p.photo, alt: p.alt, pos: p.pos, title: p.title, lead: `<p>${p.excerpt}</p>`, href: '#post', label: esc(P.readPost) })}

<section class="band" id="post" aria-label="${p.title}">
  <div class="wrap">
    <article class="article">
      <p class="post__meta"><span class="tag">${p.tag}</span><time datetime="${p.date}">${fmtDate(p.date)}</time> by ${p.author}</p>
${p.body.trim().split('\n').map(l => '      ' + l.trim()).join('\n')}
      <p><a href="pages.html">${esc(P.backToPosts)}</a></p>
    </article>
  </div>
</section>
${others.length ? `
<section class="band danfo" id="more" aria-labelledby="more-h">
  <div class="wrap">
    <div class="head"><h2 id="more-h">${esc(P.moreTitle)}</h2></div>
    <ul class="posts">
      ${others.map(o => postCard(o)).join('\n      ')}
    </ul>
  </div>
</section>` : ''}`,
  })];
});

// ---------------------------------------------------------------- Photograph credits
const credits = page({
  file: 'credits.html',
  title: `Photograph credits: ${NAME}`,
  description: `Who took the photographs on the ${NAME} site, and the licences they are shared under.`,
  body: `<section class="band">
  <div class="wrap">
    <article class="article">
      <h1>Photograph credits</h1>
      <ul>
        <li><a href="https://commons.wikimedia.org/wiki/File:Tabel_day_1_(Unsplash).jpg">Jan Kahánek</a>, <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Minimal_pencils_on_yellow_(Unsplash).jpg">Joanna Kosinska</a>, <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Close-up_of_stacked_books._(51539890528).jpg">Nenad Stojkovic</a>, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Young_person_reading_a_book_indoors_in_a_light-filled_room.jpg">Shixart1985</a>, <a href="https://creativecommons.org/licenses/by/2.0">CC BY 2.0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Senior_person_reading_a_book_indoors_closeup.jpg">Nenad Stojkovic</a>, <a href="https://creativecommons.org/licenses/by/4.0">CC BY 4.0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Open_book_with_apples_placed_on_a_wooden_table_in_a_bright_indoor_setting.jpg">Shixart1985</a>, <a href="https://creativecommons.org/licenses/by/2.0">CC BY 2.0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:An_open_book_is_placed_in_front_of_a_library_shelf.jpg">Shixart1985</a>, <a href="https://creativecommons.org/licenses/by/2.0">CC BY 2.0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Child_and_adult_point_to_pages_in_an_open_book_during_a_daytime_reading.jpg">Shixart1985</a>, <a href="https://creativecommons.org/licenses/by/2.0">CC BY 2.0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Books_in_stack_with_lamps_(Unsplash).jpg">chuttersnap chuttersnap</a>, <a href="http://creativecommons.org/publicdomain/zero/1.0/deed.en">CC0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Stack_of_multicolored_books_on_a_table.jpg">Alexander Grey</a>, <a href="http://creativecommons.org/publicdomain/zero/1.0/deed.en">CC0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Hyv%C3%A4m%C3%A4ki_Rectory_library_room.jpg">Niera</a>, <a href="http://creativecommons.org/publicdomain/zero/1.0/deed.en">CC0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Hands_holding_an_open_book_as_someone_writes_in_a_notebook_surrounded_by_scattered_pages.jpg">Shixart1985</a>, <a href="https://creativecommons.org/licenses/by/2.0">CC BY 2.0</a></li>
      </ul>
    </article>
  </div>
</section>`,
});

// ---------------------------------------------------------------- For search engines
// Dates only where they are known: a post's own date. Drafts are not in POSTS, so they are never listed.
const listed = [...PAGES.map(([f]) => [f]), ...POSTS.map(p => [`post-${p.slug}.html`, p.date])];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${listed.map(([f, date]) => `  <url><loc>${pageUrl(f)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
// /admin is not blocked here: it says noindex itself, and a crawler has to be let in to read that.
const robots = `User-agent: *
Allow: /

Sitemap: ${URL_BASE}sitemap.xml
`;

return [['index.html', home], ['about.html', about], ['events.html', events], ['pages.html', blog], ['contact.html', contact], ['credits.html', credits], ...postPages, ['sitemap.xml', sitemap], ['robots.txt', robots]];
}
