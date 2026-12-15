// POST /api/tick
// Body: { code, email, itemId, done }  done = true to tick, false to untick.
import { db } from '../lib/db.js';
import { requireClassCode } from '../lib/auth.js';
import { handle, json, readBody, cleanEmail, HttpError } from '../lib/http.js';

export const POST = handle(async (request) => {
  const body = await readBody(request);
  requireClassCode(body.code);
  const email = cleanEmail(body.email);
  const itemId = typeof body.itemId === 'string' ? body.itemId : '';
  if (typeof body.done !== 'boolean') throw new HttpError(400, 'done must be true or false.');

  const sql = db();
  const [player] = await sql`SELECT email FROM players WHERE email = ${email}`;
  if (!player) throw new HttpError(404, "We couldn't find you. Please sign up again.");
  const [item] = await sql`SELECT id FROM items WHERE id = ${itemId} AND kind = 'task' AND NOT hidden`;
  if (!item) throw new HttpError(404, 'That to-do no longer exists.');

  if (body.done) {
    await sql`INSERT INTO progress (player_email, item_id) VALUES (${email}, ${itemId})
              ON CONFLICT (player_email, item_id) DO NOTHING`;
  } else {
    await sql`DELETE FROM progress WHERE player_email = ${email} AND item_id = ${itemId}`;
  }
  const rows = await sql`SELECT item_id, ticked_at FROM progress WHERE player_email = ${email}`;
  return json({ ticks: Object.fromEntries(rows.map((r) => [r.item_id, r.ticked_at])) });
});
