// Runs the site and its admin on your own computer, saving straight into this folder (no GitHub).
//   ADMIN_PASSWORD=pick-one node tools/admin-dev.mjs
// Then open http://127.0.0.1:47824/admin/ . Port: PORT=… to change it (never use 8080 or 3000 here).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
process.env.LOCAL_REPO ||= root;
process.env.ADMIN_PASSWORD ||= 'admin';
const PORT = Number(process.env.PORT || 47824);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const handlers = {};

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) {
      const name = url.pathname.slice(5).replace(/[^a-z-]/g, '');
      handlers[name] ||= (await import(join(root, 'api', `${name}.js`))).default;
      return await handlers[name](req, res);
    }
    let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    if (p.endsWith('/')) p += 'index.html';
    const file = join(root, p);
    if (!file.startsWith(root)) throw Object.assign(new Error(), { code: 'ENOENT' });
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch (e) {
    if (e.code !== 'ENOENT') console.error(e);
    res.writeHead(e.code === 'ENOENT' ? 404 : 500); res.end(e.code === 'ENOENT' ? 'Not found' : 'Error');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Admin: http://127.0.0.1:${PORT}/admin/  (saving into ${process.env.LOCAL_REPO})`));
