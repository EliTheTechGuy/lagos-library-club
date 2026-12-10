import { handle, body, loadContent, saveContent } from './_lib.js';

// GET returns everything the editor can change; POST {content, versions, summary} publishes it.
export default async function content(req, res) {
  if (req.method === 'POST') return handle(async () => { const b = await body(req); return saveContent(b.content, b.versions, b.summary); })(req, res);
  return handle(() => loadContent(), { method: 'GET' })(req, res);
}
