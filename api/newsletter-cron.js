import { send } from './_lib.js';
import { sendDue } from './_newsletters.js';

// Run once a day by Vercel (see "crons" in vercel.json): sends the next batch of any newsletter still going out.
// Vercel signs the call with CRON_SECRET (set it in Vercel > Settings > Environment Variables); anything else is refused.
export default async function cron(req, res) {
  const secret = process.env.CRON_SECRET || '';
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return send(res, 401, { error: 'Not allowed.' });
  try {
    const r = await sendDue();
    console.log('newsletter-cron', { sent: r.sent, error: r.error });
    return send(res, 200, { sent: r.sent, error: r.error });
  } catch (e) {
    console.error('newsletter-cron', e);
    return send(res, 500, { error: e.message });
  }
}
