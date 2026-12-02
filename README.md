# Lagos Library Club

Website for the Lagos Library Club: Home, About, Events and Contact.

Plain static HTML/CSS/JS, no build server needed. Open `index.html` in a browser, or host the folder on GitHub Pages, Netlify or any static host.

## Editing

The four pages are generated from one script so the header and footer stay in sync:

```bash
node tools/build.mjs
```

Edit the copy in `tools/build.mjs`, run it, and commit the regenerated `.html` files.

## Adding a post to Pages

1. Open `tools/posts.mjs` and copy an existing post to the top of the list (newest first).
2. Give it a new `slug`, `date` (YYYY-MM-DD), `title`, `excerpt`, `photo` and `body` (plain HTML).
3. Run `node tools/build.mjs`. The Pages page and `post-<slug>.html` are written for you.

## Colours

| Name | Hex | Used for |
|---|---|---|
| Cyan | `#00D9FF` | Reading circle events, logo |
| Sun | `#FCD757` | Footer band, cream panels, logo |
| Clay | `#BC5225` | Buttons and links, author evenings, logo |
| Leaf | `#1A936F` | Monthly meetings, logo |
| Gold | `#FFC800` | Book swaps, logo |

## Still to do before launch

- **Photos** are licensed stand-ins from Wikimedia Commons (credited in `credits.html`). Replace them with photos of your own meetings.
- **Event dates, book schedule, meeting times and "free to join"** are placeholders. Each one is marked `data-assumed` in the HTML.
- **Posts on Pages** in `tools/posts.mjs` are examples. Replace them with the club's own writing.
- **Contact form** sends to `hello@lagoslibraryclub.example`. Swap in the club's real email or a form service.
