// Builds every page of the Lagos Library Club site from the content in content/*.json.
// Run: node tools/build.mjs
// The admin site edits the same JSON files and runs the same renderer (tools/site.mjs) when it saves,
// so you only need this when you change content/*.json or tools/site.mjs by hand.
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { renderSite } from './site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => JSON.parse(readFileSync(join(root, 'content', f), 'utf8'));
const files = renderSite({ site: read('site.json'), events: read('events.json'), posts: read('posts.json'), photos: read('photos.json') });

const keep = new Set(files.map(([f]) => f));
for (const f of readdirSync(root)) if (/^post-.*\.html$/.test(f) && !keep.has(f)) { unlinkSync(join(root, f)); console.log('removed', f); }
for (const [f, html] of files) { writeFileSync(join(root, f), html); console.log('wrote', f); }
