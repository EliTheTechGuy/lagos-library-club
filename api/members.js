import { handle, HttpError } from './_lib.js';
import { listMembers, removeMember, storeName, emailReady, unsubscribe } from './_members.js';

// For the admin only: GET lists everyone who signed up; DELETE ?id=… removes one person;
// PATCH ?id=…&newsletter=on|off turns their newsletters back on or off.
export default async function members(req, res) {
  if (req.method === 'PATCH') return handle(async () => {
    const q = new URL(req.url, 'http://x').searchParams;
    if (!(await unsubscribe(q.get('id'), q.get('newsletter') !== 'on'))) throw new HttpError(404, 'That member was not found.');
    return { ok: true };
  })(req, res);
  if (req.method === 'DELETE') return handle(async () => removeMember(new URL(req.url, 'http://x').searchParams.get('id')))(req, res);
  return handle(async () => {
    const setup = { storage: storeName(), email: emailReady() };
    if (!setup.storage) return { setup, members: [] };
    try { return { setup, members: await listMembers() }; }
    catch (e) { console.error(e); throw new HttpError(502, `Could not read the members list: ${e.message}`); }
  }, { method: 'GET' })(req, res);
}
