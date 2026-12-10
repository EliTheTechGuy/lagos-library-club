import { handle, body, checkPassword, sessionCookie, clearCookie, signedIn, HttpError } from './_lib.js';

// POST {password} signs in; DELETE signs out; GET says whether you are signed in.
export default async function login(req, res) {
  if (req.method === 'GET') return handle(async () => ({ signedIn: signedIn(req) }), { auth: false })(req, res);
  if (req.method === 'DELETE') return handle(async () => { res.setHeader('Set-Cookie', clearCookie); return { ok: true }; }, { auth: false })(req, res);
  return handle(async () => {
    const { password } = await body(req);
    if (!checkPassword(password)) {
      await new Promise(r => setTimeout(r, 800)); // slows down guessing
      throw new HttpError(401, 'That password is not right.');
    }
    res.setHeader('Set-Cookie', sessionCookie(req));
    return { ok: true };
  }, { auth: false, method: 'POST' })(req, res);
}
