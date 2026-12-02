// Blog posts for the Lagos Library Club. Newest first.
// To add a post: copy one entry, give it a new slug, date (YYYY-MM-DD), photo and body, then run
//   node tools/build.mjs
// The Pages page and post-<slug>.html are written for you.
// photo: an id from tools/build.mjs DIM (the files in assets/img). Body: plain HTML, one tag per line.
// These four posts are examples: replace them with the club's own writing.

export const POSTS = [
  {
    slug: 'purple-hibiscus-meeting-notes',
    date: '2026-11-28',
    tag: 'Meeting notes',
    author: 'the club',
    title: 'What we said about Purple Hibiscus',
    excerpt: 'Our November meeting on Adichie’s first novel: silence, fathers, and the moment the house in Enugu changes.',
    photo: 'f198191944',
    alt: 'An open book with two apples on a wooden table',
    pos: '50% 55%',
    body: `
<p>November’s book was Chimamanda Ngozi Adichie’s first novel, and it started the longest conversation we have had all year.</p>
<h2>The quiet at the centre</h2>
<p>Most of the room came back to Kambili’s silence. Some read it as fear, some as loyalty, and a few as the only power she had. Nobody agreed, which is exactly what a good meeting looks like.</p>
<blockquote>“It is the first book where I felt the house itself was a character.”</blockquote>
<h2>Aunty Ifeoma’s kitchen</h2>
<p>The visit to Nsukka was everyone’s favourite part: the noise, the shared plates, the laughing at the table. Several members said it was the first time they breathed while reading.</p>
<h2>What we are reading next</h2>
<p>December’s book is <em>My Sister, the Serial Killer</em> by Oyinkan Braithwaite. It is short, sharp and set right here in Lagos. See you on the last Saturday.</p>`,
  },
  {
    slug: 'five-lagos-novels',
    date: '2026-11-14',
    tag: 'Reading list',
    author: 'the club',
    title: 'Five novels set in Lagos',
    excerpt: 'The city as our members know it, from the danfo to the island: five books to read before the year ends.',
    photo: 'f182426609',
    alt: 'A stack of books in many colours on a table',
    pos: '50% 45%',
    body: `
<p>We asked members which books get Lagos right. These five came up again and again.</p>
<ul>
<li><strong>My Sister, the Serial Killer</strong> by Oyinkan Braithwaite: a thriller that moves as fast as the city.</li>
<li><strong>Welcome to Lagos</strong> by Chibundu Onuzo: five strangers arrive and try to make a life.</li>
<li><strong>Every Day Is for the Thief</strong> by Teju Cole: a short, sharp return home.</li>
<li><strong>Americanah</strong> by Chimamanda Ngozi Adichie: the Lagos chapters alone are worth it.</li>
<li><strong>Stay With Me</strong> by Ayọ̀bámi Adébáyọ̀: a marriage under pressure, between Ilesa and Lagos.</li>
</ul>
<p>Two of them are on our list for the coming months. Read ahead, or bring one to the next book swap.</p>`,
  },
  {
    slug: 'host-a-reading-circle',
    date: '2026-10-30',
    tag: 'How to',
    author: 'the club',
    title: 'How to host a reading circle at home',
    excerpt: 'One short story, six chairs and an hour: everything you need to run a reading circle in your own living room.',
    photo: 'f196893635',
    alt: 'Hands holding an open book while notes are written in a notebook',
    body: `
<p>Our second-Wednesday reading circles started in members’ living rooms. Here is how to run one yourself.</p>
<h2>Pick something short</h2>
<p>A short story or a long poem that can be read aloud in twenty minutes. Everyone hears it together, so nobody arrives unprepared.</p>
<h2>Keep it small</h2>
<p>Six to eight people is enough. Fewer voices means everyone talks, including the quiet ones.</p>
<h2>One rule</h2>
<p>Everyone speaks once before anyone speaks twice. It is the only rule we keep, and it works every time.</p>
<p>Want help starting one near you? <a class="link" href="contact.html#join">Write to us</a>.</p>`,
  },
  {
    slug: 'how-we-choose-the-book',
    date: '2026-10-12',
    tag: 'Club news',
    author: 'the club',
    title: 'How we choose the book each month',
    excerpt: 'Three titles, one vote and a winner by the first Sunday. Here is how the monthly pick works.',
    photo: 'c877',
    alt: 'The page edges of a tall stack of well-read books',
    body: `
<p>Every month starts with a vote, and every member gets one.</p>
<h2>Three titles go on the list</h2>
<p>Members suggest books in the group chat during the last week of the month. The hosts pick three that are easy to find in Lagos bookshops or as e-books.</p>
<h2>One vote each</h2>
<p>The vote stays open for three days. The winner is announced by the first Sunday, so there are four weeks to read.</p>
<h2>Losing books come back</h2>
<p>A title that loses twice goes on the members’ shelf for the next book swap, so it still finds a reader.</p>`,
  },
];
