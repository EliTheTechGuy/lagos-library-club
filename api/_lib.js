// Shared code for the admin site's API (Vercel serverless functions in /api).
// Settings, all in Vercel > Project > Settings > Environment Variables:
//   ADMIN_PASSWORD   the one password the editor signs in with
//   SESSION_SECRET   any long random string (signs the sign-in cookie; change it to sign everyone out)
//   GITHUB_TOKEN     a fine-grained GitHub token with "Contents: read and write" on this repo only
//   GITHUB_REPO      owner/name, default elithetechguy/lagos-library-club
//   GITHUB_BRANCH    default main (Vercel deploys the public site from it)
// For local testing, LOCAL_REPO=<folder> makes it read and write files in that folder instead of GitHub.
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { readFile, writeFile, readdir, unlink, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { renderSite } from '../tools/site.mjs';
import { checkContent, cleanBody } from '../tools/content-rules.mjs';

export const FILES = ['site', 'events', 'posts', 'photos'];
const env = k => process.env[k] || '';
const sha1 = s => createHash('sha1').update(s).digest('hex');
const COOKIE = 'llc_admin';
const DAYS = 30;

// ---------------------------------------------------------------- responses
export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
export function handle(fn, { auth = true, method } = {}) {
  return async (req, res) => {
    try {
      if (method && req.method !== method) throw new HttpError(405, 'Method not allowed');
      if (auth && !signedIn(req)) throw new HttpError(401, 'Please sign in again.');
      send(res, 200, await fn(req, res));
    } catch (e) {
      if (!e.status) console.error(e);
      send(res, e.status || 500, { error: e.status ? e.message : 'Something went wrong on the server. Try again in a minute.' });
    }
  };
}
export async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

// ---------------------------------------------------------------- sign-in (one shared password)
const secret = () => env('SESSION_SECRET') || sha1('llc:' + env('ADMIN_PASSWORD'));
const sign = v => createHmac('sha256', secret()).update(v).digest('base64url');
export function checkPassword(given) {
  const want = env('ADMIN_PASSWORD');
  if (!want) throw new HttpError(500, 'The admin password is not set up yet (ADMIN_PASSWORD).');
  const a = createHash('sha256').update(String(given || '')).digest();
  const b = createHash('sha256').update(want).digest();
  return timingSafeEqual(a, b);
}
export function sessionCookie(req) {
  const v = Buffer.from(JSON.stringify({ exp: Date.now() + DAYS * 864e5 })).toString('base64url');
  const secure = (req.headers['x-forwarded-proto'] || '').includes('https') ? '; Secure' : '';
  return `${COOKIE}=${v}.${sign(v)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DAYS * 86400}${secure}`;
}
export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;
export function signedIn(req) {
  if (!env('ADMIN_PASSWORD')) return false;
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(req.headers.cookie || '');
  if (!m) return false;
  const [v, s] = m[1].split('.');
  if (!v || !s || sign(v).length !== s.length || !timingSafeEqual(Buffer.from(sign(v)), Buffer.from(s))) return false;
  try { return JSON.parse(Buffer.from(v, 'base64url').toString()).exp > Date.now(); } catch { return false; }
}

// ---------------------------------------------------------------- storage: GitHub (live) or a local folder (testing)
const repo = () => env('GITHUB_REPO') || 'elithetechguy/lagos-library-club';
const branch = () => env('GITHUB_BRANCH') || 'main';
async function gh(path, opts = {}) {
  if (!env('GITHUB_TOKEN')) throw new HttpError(500, 'The admin site is not connected to GitHub yet (GITHUB_TOKEN).');
  const r = await fetch(`https://api.github.com/repos/${repo()}${path}`, {
    ...opts,
    headers: { Authorization: `Bearer ${env('GITHUB_TOKEN')}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'llc-admin', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  if (!r.ok) {
    const t = await r.text();
    const err = new HttpError(r.status === 401 || r.status === 403 ? 500 : r.status, `GitHub said ${r.status}: ${t.slice(0, 200)}`);
    err.gh = r.status;
    throw err;
  }
  return r.json();
}
const local = () => env('LOCAL_REPO');

async function readFilesAt(ref) {
  const out = {};
  for (const f of FILES) {
    if (local()) out[f] = await readFile(join(local(), 'content', `${f}.json`), 'utf8');
    else {
      const j = await gh(`/contents/content/${f}.json?ref=${ref}`);
      out[f] = Buffer.from(j.content, 'base64').toString('utf8');
    }
  }
  return out;
}
const headSha = async () => (local() ? 'local' : (await gh(`/git/ref/heads/${branch()}`)).object.sha);

export async function loadContent() {
  const head = await headSha();
  const raw = await readFilesAt(head);
  const content = Object.fromEntries(FILES.map(f => [f, JSON.parse(raw[f])]));
  return { content, versions: Object.fromEntries(FILES.map(f => [f, sha1(raw[f])])) };
}

// Writes files ({path: string | {base64}}) and deletes paths in one commit on the live branch.
async function commit(message, files, remove = []) {
  if (local()) {
    for (const [p, v] of Object.entries(files)) {
      await mkdir(dirname(join(local(), p)), { recursive: true });
      await writeFile(join(local(), p), typeof v === 'string' ? v : Buffer.from(v.base64, 'base64'));
    }
    for (const p of remove) await unlink(join(local(), p)).catch(() => {});
    return { sha: 'local', changed: true };
  }
  for (let attempt = 0; ; attempt++) {
    const head = await gh(`/git/ref/heads/${branch()}`);
    const parent = await gh(`/git/commits/${head.object.sha}`);
    const tree = [];
    for (const [path, v] of Object.entries(files)) {
      if (typeof v === 'string') tree.push({ path, mode: '100644', type: 'blob', content: v });
      else tree.push({ path, mode: '100644', type: 'blob', sha: (await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: v.base64, encoding: 'base64' }) })).sha });
    }
    for (const path of remove) tree.push({ path, mode: '100644', type: 'blob', sha: null });
    const t = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: parent.tree.sha, tree }) });
    if (t.sha === parent.tree.sha) return { sha: head.object.sha, changed: false };
    const c = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: t.sha, parents: [head.object.sha] }) });
    try {
      await gh(`/git/refs/heads/${branch()}`, { method: 'PATCH', body: JSON.stringify({ sha: c.sha, force: false }) });
      return { sha: c.sha, changed: true };
    } catch (e) {
      if (e.gh === 422 && attempt < 2) continue; // someone pushed in between: rebuild on top of the new head
      throw e;
    }
  }
}

async function postFilesOnBranch() {
  if (local()) return (await readdir(local())).filter(f => /^post-.*\.html$/.test(f));
  const head = await gh(`/git/ref/heads/${branch()}`);
  const c = await gh(`/git/commits/${head.object.sha}`);
  const t = await gh(`/git/trees/${c.tree.sha}`);
  return t.tree.map(e => e.path).filter(f => /^post-.*\.html$/.test(f));
}

const json = v => JSON.stringify(v, null, 2) + '\n';

// Saves the whole content, re-renders every page and commits it all at once.
export async function saveContent(content, versions, summary) {
  content = { site: content.site, events: content.events, posts: content.posts, photos: content.photos };
  content.posts = (content.posts || []).map(p => ({ ...p, body: cleanBody(p.body) }));
  const problems = checkContent(content);
  if (problems.length) throw new HttpError(400, problems.join('\n'));
  // refuse to overwrite edits made elsewhere since the editor loaded the content
  const now = await readFilesAt(await headSha());
  const clash = FILES.filter(f => versions && versions[f] && sha1(now[f]) !== versions[f]);
  if (clash.length && !local()) throw new HttpError(409, 'The site was changed somewhere else since you opened the admin. Reload the page to get the latest version, then make your change again.');
  const pages = renderSite(content);
  const files = Object.fromEntries(FILES.map(f => [`content/${f}.json`, json(content[f])]));
  for (const [f, html] of pages) files[f] = html;
  const keep = new Set(pages.map(([f]) => f));
  const remove = (await postFilesOnBranch()).filter(f => !keep.has(f));
  const msg = `Admin: ${String(summary || 'update site content').slice(0, 120)}`;
  const r = await commit(msg, files, remove);
  const fresh = await readFilesAt(local() ? 'local' : r.sha);
  return { ...r, versions: Object.fromEntries(FILES.map(f => [f, sha1(fresh[f])])) };
}

// Stores the three sizes of a new photo (made in the browser) under assets/img. The photo's details are saved
// with the rest of the content when the editor presses Publish.
export async function savePhoto({ id, sizes }) {
  if (!/^u[a-z0-9]{6,24}$/.test(id || '')) throw new HttpError(400, 'Bad photo id.');
  const files = {};
  for (const [suffix, b64] of Object.entries(sizes || {})) {
    if (!['500', '960', 'full'].includes(suffix)) throw new HttpError(400, 'Bad photo size.');
    if (!/^[A-Za-z0-9+/=]+$/.test(b64) || b64.length > 2_000_000) throw new HttpError(400, 'That photo is too large.');
    const buf = Buffer.from(b64, 'base64');
    if (buf[0] !== 0xff || buf[1] !== 0xd8) throw new HttpError(400, 'Photos must be JPEG.');
    files[`assets/img/photo-${id}${suffix === 'full' ? '' : `-${suffix}`}.jpg`] = { base64: b64 };
  }
  if (!files[`assets/img/photo-${id}-500.jpg`] || !files[`assets/img/photo-${id}-960.jpg`]) throw new HttpError(400, 'The photo upload was incomplete.');
  return commit(`Admin: upload photo ${id}`, files);
}
