// Builds the four pages of the Lagos Library Club site from shared parts.
// Run: node tools/build.mjs   (writes index.html, about.html, events.html, contact.html)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const NAME = 'Lagos Library Club';
const MAIN = { label: 'Join the club', href: 'contact.html#join' };

// ---------------------------------------------------------------- photographs (stand-ins, see README)
const FULL = new Set(['d183', 'c822', 'c877', 'f191635636', 'f181219292', 'f198191944', 'f197293353', 'f203273534', 'f61756279']);
const DIM = {
  d183: [1280, 853], c822: [1280, 853], c877: [1280, 853], f191635636: [1280, 853], f181219292: [1280, 853],
  f198191944: [1280, 853], f197293353: [1280, 853], f203273534: [1280, 853], f61756279: [1280, 853],
  f182426609: [960, 1433], f195053383: [960, 722], f196893635: [960, 640],
};
const SRC = id => (id.startsWith('f') ? 'stand-in' : 'library-057');
function srcset(id) {
  const s = [`assets/img/photo-${id}-500.jpg 500w`, `assets/img/photo-${id}-960.jpg 960w`];
  if (FULL.has(id)) s.push(`assets/img/photo-${id}.jpg 1280w`);
  return s.join(', ');
}
function best(id) { return FULL.has(id) ? `assets/img/photo-${id}.jpg` : `assets/img/photo-${id}-960.jpg`; }
function img(id, alt, { sizes = '(max-width: 1023px) 100vw, 50vw', cls = '', extra = '', subject = 'books' } = {}) {
  const [w, h] = DIM[id];
  return `<img${cls ? ` class="${cls}"` : ''} src="${best(id)}" srcset="${srcset(id)}" sizes="${sizes}" width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async" data-source="${SRC(id)}" data-subject="${subject}"${extra}>`;
}
function heroImg(id, alt, pos = '50% 50%') {
  const [w, h] = DIM[id];
  return `<img class="hero__bg" data-phone-fill src="${best(id)}" srcset="${srcset(id)}" sizes="(max-width: 639px) 220vw, 100vw" width="${w}" height="${h}" alt="${alt}" style="--ly-pos: ${pos}" fetchpriority="high" decoding="async" data-source="${SRC(id)}" data-subject="books">`;
}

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

const HOURS = `<dl class="hours" data-assumed><dt>Meeting</dt><dd>Last Saturday, 3 pm</dd><dt>Circle</dt><dd>2nd Wednesday, 6:30 pm</dd></dl>`;

function footer({ closeH = 'Come to the next meeting', closeLead = 'Write to us and we send the date, the book and the venue.', closeHref = MAIN.href } = {}) {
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
          <address class="footer__address">Meetings across Lagos</address>
          <p>The venue goes to members a week before each meeting.</p>
        </div>
        <div class="span-6 start-7 stack-4">
          <h3>Meeting times</h3>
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
const home = page({
  file: 'index.html',
  title: `${NAME}: a monthly book club in Lagos`,
  description: 'One book a month, read at your own pace and talked through together on the last Saturday. New readers welcome.',
  moments: ['word-highlight'],
  css: `  .strip-row { margin-top: var(--s-8); }
  @media (max-width: 639px) { .strip-row { margin-top: var(--s-6); } .strip-row .pl-photo:nth-child(n+3) { display: none; } }`,
  body: `${hero({
    photo: 'f197293353', alt: 'An open book standing on a table in front of a full bookshelf', pos: '50% 55%',
    h1: 'A book club for readers in Lagos',
    lead: 'One book a month and one long conversation about it. New readers are welcome at every meeting.',
  })}

  <section class="section" id="visit" data-place="visit" aria-labelledby="visit-h">
    <div class="wrap">
      <div class="section-head"><h2 id="visit-h">When the club meets</h2></div>
      <div class="grid grid--top">
      <div class="visit visit--card span-6">
        <div class="visit__cols">
          <div class="visit__col stack-4">
            <address class="visit__address">Across Lagos<br>Venue sent with your invitation</address>
            <a class="link" href="events.html">See the dates${ARROW}</a>
          </div>
          <div class="visit__col">
            ${HOURS}
          </div>
        </div>
        <ul class="visit__rows">
          <li><span>Cost</span><span data-assumed>Free to join</span></li>
          <li><span>Bring</span><span>The book, finished or not</span></li>
        </ul>
      </div>
      <figure class="pl-photo pl-photo--end span-6 start-7" style="--pl-r: 1.33">${img('f203273534', 'Two readers pointing at the pages of an open book together', { sizes: '(max-width: 1023px) 100vw, 588px' })}</figure>
      </div>
    </div>
  </section>

  <section class="section" id="reading" style="--h: 1; --hm: 2" aria-labelledby="reading-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="reading-h">The club’s reading list</h2>
        <p>Chosen by a members' vote each month. <a class="link" href="events.html">See every meeting${ARROW}</a></p>
      </div>
      <div class="grid grid--top">
        <div class="span-4">
          <p class="t-label">Coming up</p>
          <ul class="rows">
            <li><span class="rows__name">My Sister, the Serial Killer<small>Oyinkan Braithwaite</small></span><span class="rows__value" data-assumed>Dec</span></li>
            <li><span class="rows__name">Stay With Me<small>Ayọ̀bámi Adébáyọ̀</small></span><span class="rows__value" data-assumed>Jan</span></li>
            <li><span class="rows__name">The Fishermen<small>Chigozie Obioma</small></span><span class="rows__value" data-assumed>Feb</span></li>
          </ul>
        </div>
        <div class="span-4">
          <p class="t-label">Last season</p>
          <ul class="rows">
            <li><span class="rows__name">Purple Hibiscus<small>Chimamanda Ngozi Adichie</small></span><span class="rows__value" data-assumed>Nov</span></li>
            <li><span class="rows__name">Welcome to Lagos<small>Chibundu Onuzo</small></span><span class="rows__value" data-assumed>Oct</span></li>
            <li><span class="rows__name">Season of Crimson Blossoms<small>Abubakar Adam Ibrahim</small></span><span class="rows__value" data-assumed>Sep</span></li>
          </ul>
        </div>
        <div class="span-4">
          <p class="t-label">Members' favourites</p>
          <ul class="rows">
            <li><span class="rows__name">Things Fall Apart<small>Chinua Achebe</small></span><span class="rows__value">1958</span></li>
            <li><span class="rows__name">The Famished Road<small>Ben Okri</small></span><span class="rows__value">1991</span></li>
            <li><span class="rows__name">Half of a Yellow Sun<small>Chimamanda Ngozi Adichie</small></span><span class="rows__value">2006</span></li>
          </ul>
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

  <section class="section statement" id="promise" data-moment="word-highlight" aria-label="How we read">
    <div class="wrap">
      <p class="t-label">How we read</p>
      <p class="mo-wh__text">We read one book a month, slowly and together. Nobody has to finish it, nobody has to like it, and everybody gets to say <strong>what they think</strong> before we go home.</p>
    </div>
  </section>`,
});

// ---------------------------------------------------------------- About
const about = page({
  file: 'about.html',
  title: `About the ${NAME}: who we are and how we read`,
  description: 'A reading group of Lagos readers who choose one book together each month and meet to talk it through.',
  moments: ['photo-chapters'],
  css: `  .story p.t-lead { font-size: 20px; line-height: 30px; }`,
  body: `${hero({
    photo: 'f191635636', alt: 'A reader holding an open book in a bright room by a window', pos: '50% 40%',
    h1: 'A reading club run by Lagos readers',
    lead: 'A monthly meeting, a shelf to swap from and time to talk. Open to anyone who reads in English.',
  })}

  <section class="section story" id="story" aria-labelledby="story-h">
    <div class="wrap grid grid--top">
      <div class="span-6 stack-4">
        <h2 id="story-h">Why the club exists</h2>
        <p class="t-lead">In Lagos most reading happens alone: in traffic, on a lunch break, late at night when the house is quiet.</p>
        <p class="t-lead">The club gives those books a room. Each month we choose one title, read it at our own pace and meet to talk it through.</p>
        <p class="t-lead">Some of us read every page twice. Some come for the conversation. Both are welcome.</p>
        <p><a class="link" href="events.html">See the next meetings${ARROW}</a></p>
      </div>
      <figure class="pl-photo pl-photo--end span-6 start-7" style="--pl-r: 1.33">${img('f181219292', 'An older reader turning the pages of a paperback', { sizes: '(max-width: 1023px) 100vw, 588px' })}</figure>
    </div>
  </section>

  <section class="section" id="month" data-moment="photo-chapters" aria-labelledby="month-h">
    <div class="wrap mo-ph">
      <div class="mo-ph__head"><h2 id="month-h">How a month in the club works</h2><p>Four weeks and one book, from the vote to the last word.</p></div>
      <ol class="mo-ph__list">
        <li class="mo-ph__ch">
          <figure class="mo-ph__pic"><img src="assets/img/photo-c877.jpg" alt="A tall stack of books waiting to be chosen" width="1280" height="853" data-source="library-057" data-subject="books"></figure>
          <h3>Week one: we choose</h3>
          <p>Members vote on three titles. The winner is announced by the first Sunday of the month.</p>
        </li>
        <li class="mo-ph__ch">
          <figure class="mo-ph__pic"><img src="assets/img/photo-f198191944.jpg" alt="An open book with two apples on a wooden table" width="1280" height="853" data-source="stand-in" data-subject="books"></figure>
          <h3>Weeks two and three: we read</h3>
          <p>Read at your own pace. A short guide with five questions goes out halfway through.</p>
        </li>
        <li class="mo-ph__ch">
          <figure class="mo-ph__pic"><img src="assets/img/photo-f196893635-960.jpg" alt="Hands holding an open book while notes are written in a notebook" width="960" height="640" data-source="stand-in" data-subject="books"></figure>
          <h3>Last Saturday: we meet</h3>
          <p>Two hours of talk and tea. Everyone speaks once before anyone speaks twice.</p>
        </li>
      </ol>
    </div>
  </section>

  <section class="section" id="expect" aria-labelledby="expect-h">
    <div class="wrap grid grid--top">
      <div class="span-6">
        <div class="section-head">
          <h2 id="expect-h">What to expect at a meeting</h2>
          <p>Small groups, plain talk and no homework. <a class="link" href="contact.html#faq">Read the questions new members ask${ARROW}</a></p>
        </div>
        <ul class="rows">
          <li><span class="rows__name">Come as you are<small>Half-read books and first-timers are normal here.</small></span></li>
          <li><span class="rows__name">One voice at a time<small>A host keeps the talk moving and makes room for quiet readers.</small></span></li>
          <li><span class="rows__name">Bring a friend<small>Guests can sit in on any meeting before joining.</small></span></li>
          <li><span class="rows__name">Swap a book<small>A shelf travels with us. Leave one, take one home.</small></span></li>
        </ul>
      </div>
      <figure class="pl-photo pl-photo--end span-6 start-7" style="--pl-r: .8">${img('f182426609', 'A stack of books in many colours on a table', { sizes: '(max-width: 1023px) 100vw, 588px' })}</figure>
    </div>
  </section>`,
});

// ---------------------------------------------------------------- Events
const EVENTS = [
  ['meeting', 'Monthly meeting: My Sister, the Serial Killer', 'Oyinkan Braithwaite’s Lagos thriller. Venue sent a week before.', 'Sat 26 Dec, 15:00'],
  ['swap', 'Book swap', 'Bring two books you have finished, take two home.', 'Sat 9 Jan, 11:00'],
  ['circle', 'Reading circle: short stories', 'One short story read aloud and talked through in an evening.', 'Wed 13 Jan, 18:30'],
  ['meeting', 'Monthly meeting: Stay With Me', 'Ayọ̀bámi Adébáyọ̀’s novel of a marriage in Ilesa and Lagos.', 'Sat 30 Jan, 15:00'],
  ['author', 'Author evening', 'A Nigerian writer in conversation, with questions from members.', 'Fri 19 Feb, 18:30'],
  ['meeting', 'Monthly meeting: The Fishermen', 'Chigozie Obioma’s story of four brothers in Akure.', 'Sat 27 Feb, 15:00'],
];
const PEEK = {
  meeting: ['f203273534', 'Two readers pointing at the pages of an open book together'],
  swap: ['f182426609', 'A stack of books in many colours ready to be swapped'],
  circle: ['f196893635', 'Hands holding an open book while notes are written in a notebook'],
  author: ['d183', 'An open notebook with a pencil across its pages'],
};
const events = page({
  file: 'events.html',
  title: `Events at the ${NAME}: meetings, swaps and author evenings`,
  description: 'Dates for the next three months of book club meetings, reading circles, book swaps and author evenings in Lagos.',
  moments: [],
  css: `  #upcoming .rows li { cursor: default; }
  #upcoming .grid.fill { flex: none; }
  @media (max-width: 1023px) { #upcoming .grid.fill > .frame--fill { flex: none; height: auto; aspect-ratio: 4 / 3; } }
  .kinds { display: grid; gap: var(--s-6); }
  .kinds h3 { font: 500 20px/28px var(--font-text); margin: 0 0 var(--s-2); }
  .kinds p { margin: 0; }
  .kinds .bar { height: 6px; background: var(--k); margin-bottom: var(--s-5); }`,
  body: `${hero({
    photo: 'f198191944', alt: 'An open book with two apples on a wooden table', pos: '50% 55%',
    h1: 'Book club events in Lagos',
    lead: 'Monthly meetings, reading circles, book swaps and author evenings. Every event is free for members.',
    href: '#upcoming', label: 'See the dates',
  })}

  <section class="section" id="upcoming" aria-labelledby="upcoming-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="upcoming-h">Upcoming events</h2>
        <p>The next three months. Members get the venue a week before. <a class="link" href="${MAIN.href}">Ask to join${ARROW}</a></p>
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
        <h2 id="kinds-h">Four kinds of club evening</h2>
        <p>Each colour on the list above marks one of them.</p>
      </div>
      <div class="grid kinds">
        <div class="span-3" style="--k: var(--c-leaf)"><div class="bar"></div><h3>Monthly meeting</h3><p>The month’s book, two hours of talk and tea on the last Saturday.</p></div>
        <div class="span-3" style="--k: var(--c-cyan)"><div class="bar"></div><h3>Reading circle</h3><p>A short story or a poem read aloud together on a weekday evening.</p></div>
        <div class="span-3" style="--k: var(--c-gold)"><div class="bar"></div><h3>Book swap</h3><p>Bring what you have finished and leave with something new.</p></div>
        <div class="span-3" style="--k: var(--c-clay)"><div class="bar"></div><h3>Author evening</h3><p>A writer talks about their work and answers members’ questions.</p></div>
      </div>
    </div>
  </section>`,
});

// ---------------------------------------------------------------- Contact
const contact = page({
  file: 'contact.html',
  title: `Contact the ${NAME}: ask to join or ask a question`,
  description: 'Write to the Lagos Library Club to join the next meeting. We reply within two days with the book and the venue.',
  moments: ['picture-develops'],
  css: `  .join-form { background: var(--g-alt); padding: var(--s-7); }
  .join-form .form { display: grid; grid-template-columns: 1fr; gap: var(--s-5); }
  .join-form .form > * { grid-column: 1 / -1; }
  .develop { margin: 0; overflow: hidden; height: min(620px, var(--ly-fit, 620px)); }
  .develop > img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .field textarea { width: 100%; min-height: 120px; font: inherit; font-size: 16px; padding: 12px 14px; border: 1px solid var(--line-strong); border-radius: var(--r-sm); background: var(--bg); color: var(--ink); }
  @media (max-width: 1023px) { .develop { height: auto; aspect-ratio: 4 / 3; margin-top: var(--s-7); } }
  @media (max-width: 639px) { .join-form { padding: var(--s-5); } }`,
  body: `${hero({
    photo: 'c822', alt: 'Two sharpened pencils on a bright yellow ground', pos: '30% 50%',
    h1: 'Contact the Lagos Library Club',
    lead: 'Ask to join or ask us anything. We reply within two days with the next book and the venue.',
    href: '#join',
  })}

  <section class="section" id="join" aria-labelledby="join-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="join-h">Ask to join the club</h2>
        <p>Tell us a little about what you read. We reply within two days.</p>
      </div>
      <div class="grid grid--top">
        <div class="join-form span-6">
          <form class="form" action="mailto:hello@lagoslibraryclub.example" method="post" enctype="text/plain" data-endpoint="" data-sent="Your request to join is in. We reply within two days." novalidate>
            <div class="field"><label for="f-name">Your name</label>
              <input id="f-name" name="name" type="text" autocomplete="name" required aria-describedby="f-name-err">
              <p class="field__error" id="f-name-err" hidden>Write the name we should greet you by.</p></div>
            <div class="field"><label for="f-email">Email</label>
              <input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="f-email-err">
              <p class="field__error" id="f-email-err" hidden>Write an email address with an @, like name@example.com.</p></div>
            <div class="field"><label for="f-reads">A book you loved lately</label>
              <input id="f-reads" name="book" type="text" autocomplete="off" aria-describedby="f-reads-err">
              <p class="field__error" id="f-reads-err" hidden>Write a title, or leave this empty.</p></div>
            <div class="field"><label for="f-msg">Anything else</label>
              <textarea id="f-msg" name="message" aria-describedby="f-msg-err"></textarea>
              <p class="field__error" id="f-msg-err" hidden>Write a short message, or leave this empty.</p></div>
            <div class="btn-row"><button class="btn btn--primary" type="submit">Join the club</button></div>
            <p class="form__status" role="status" data-form-status></p>
          </form>
        </div>
        <figure class="develop span-6 start-7" data-moment="picture-develops">${img('d183', 'An open notebook with a pencil across its pages on a dark wooden table', { sizes: '(max-width: 1023px) 100vw, 588px' })}</figure>
      </div>
    </div>
  </section>

  <section class="section" id="faq" aria-labelledby="faq-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="faq-h">Questions new members ask</h2>
        <p>Something else on your mind? <a class="link" href="#join">Write to us${ARROW}</a></p>
      </div>
      <div class="faq">
        <div class="faq__item"><h3>Do I have to finish the book?</h3><p>No. Come with what you have read; the talk always has room for half a book.</p></div>
        <div class="faq__item"><h3>Does it cost anything?</h3><p data-assumed>Joining is free. Some venues ask for a small drinks order.</p></div>
        <div class="faq__item"><h3>Where are meetings held?</h3><p>At partner spaces across Lagos. Members get the venue a week before each meeting.</p></div>
        <div class="faq__item"><h3>Can I bring a friend?</h3><p>Yes. Guests can sit in on any meeting before they decide to join.</p></div>
      </div>
    </div>
  </section>`,
  foot: { closeH: 'See you at the next meeting', closeLead: 'Monthly meetings on the last Saturday, reading circles on the second Wednesday.', closeHref: '#join' },
});

// ---------------------------------------------------------------- Blog
// Every post lives in tools/posts.mjs: add one there, run this script, and the Blog page and the post's own
// page (post-<slug>.html) are written. Newest first.
const { POSTS } = await import('./posts.mjs');
const fmtDate = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const postCard = (p, sizes = '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 384px') => `<a class="post-card" href="post-${p.slug}.html">
            <figure class="pl-photo" style="--pl-r: 1.33">${img(p.photo, p.alt, { sizes })}</figure>
            <p class="post-card__meta"><time datetime="${p.date}">${fmtDate(p.date)}</time> · ${p.tag}</p>
            <h3 class="post-card__title">${p.title}</h3>
            <p class="post-card__excerpt">${p.excerpt}</p>
            <span class="link">Read the post${ARROW}</span>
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
const blog = page({
  file: 'pages.html',
  title: `Pages from the ${NAME}: meeting notes and reading lists`,
  description: 'Notes from our meetings, reading lists and ideas for reading together, written by members of the Lagos Library Club.',
  moments: [],
  css: BLOG_CSS,
  body: `${hero({
    photo: 'f195053383', alt: 'A quiet reading room with wooden shelves, a round table and cushioned chairs', pos: '50% 55%',
    h1: 'Pages from the Lagos Library Club',
    lead: 'Notes from our meetings, reading lists and ideas for reading together, written by members.',
    href: '#posts', label: 'Read the latest',
  })}

  <section class="section" id="posts" aria-labelledby="posts-h">
    <div class="wrap">
      <div class="section-head"><h2 id="posts-h">Latest posts</h2><p>${POSTS.length} posts so far, newest first.</p></div>
      <a class="post-card post-feature grid" href="post-${lead.slug}.html">
        <figure class="pl-photo span-7" style="--pl-r: 1.5">${img(lead.photo, lead.alt, { sizes: '(max-width: 1023px) 100vw, 690px' })}</figure>
        <div class="span-5 stack-4">
          <p class="post-card__meta"><time datetime="${lead.date}">${fmtDate(lead.date)}</time> · ${lead.tag}</p>
          <h3 class="post-card__title">${lead.title}</h3>
          <p class="post-card__excerpt">${lead.excerpt}</p>
          <span class="link">Read the post${ARROW}</span>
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
    body: `${hero({ photo: p.photo, alt: p.alt, pos: p.pos || '50% 50%', h1: p.title, lead: `${p.excerpt}`, href: '#post', label: 'Read the post' })}

  <section class="section" id="post" aria-label="${p.title}">
    <div class="wrap">
      <article class="article">
        <p class="article__meta"><time datetime="${p.date}">${fmtDate(p.date)}</time> · ${p.tag} · by ${p.author}</p>
${p.body.trim().split('\n').map(l => '        ' + l.trim()).join('\n')}
        <p><a class="link" href="pages.html">Back to all posts${ARROW}</a></p>
      </article>
    </div>
  </section>

  <section class="section" id="more" aria-labelledby="more-h">
    <div class="wrap">
      <div class="section-head"><h2 id="more-h">More from Pages</h2></div>
      <div class="grid post-grid">
${others.map(o => `        <div class="span-4">${postCard(o)}</div>`).join('\n')}
      </div>
    </div>
  </section>`,
  })];
});

for (const [f, html] of [['index.html', home], ['about.html', about], ['events.html', events], ['pages.html', blog], ['contact.html', contact], ...postPages]) {
  writeFileSync(join(root, f), html);
  console.log('wrote', f);
}
