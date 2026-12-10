import { handle, HttpError } from './_lib.js';
import { listMembers, removeMember, storeName, emailReady } from './_members.js';

// For the admin only: GET lists everyone who signed up; DELETE ?id=… removes one person.
export default async function members(req, res) {
  if (req.method === 'DELETE') return handle(async () => removeMember(new URL(req.url, 'http://x').searchParams.get('id')))(req, res);
  return handle(async () => {
    const setup = { storage: storeName(), email: emailReady() };
    if (!setup.storage) return { setup, members: [] };
    try { return { setup, members: await listMembers() }; }
    catch (e) { console.error(e); throw new HttpError(502, `Could not read the members list: ${e.message}`); }
  }, { method: 'GET' })(req, res);
}
