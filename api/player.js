// POST /api/player
// Body: { code }                -> just checks the class code
//       { code, email, name }   -> signs up (or updates the name), then returns their checklist
//       { code, email }         -> returning player on a remembered device
import { db } from '../lib/db.js';
import { requireClassCode } from '../lib/auth.js';
import { handle, json, readBody, cleanEmail, cleanText, HttpError } from '../lib/http.js';
import { playerBundle } from '../lib/data.js';

export const POST = handle(async (request) => {
  const body = await readBody(request);
  requireClassCode(body.code);
  if (body.email == null || body.email === '') return json({ ok: true });

  const sql = db();
  const email = cleanEmail(body.email);
  let rows;
  if (body.name != null && body.name !== '') {
    const name = cleanText(body.name, 'Name', 80);
    rows = await sql`
      INSERT INTO players (email, name) VALUES (${email}, ${name})
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING email, name, created_at, (xmax = 0) AS is_new`;
    // New players have already been to a practice by the time they get the
    // class code, so "Come to your first practice" starts ticked for them.
    if (rows[0].is_new) {
      await sql`INSERT INTO progress (player_email, item_id)
                SELECT ${email}, id FROM items WHERE id = 'practice'
                ON CONFLICT (player_email, item_id) DO NOTHING`;
    }
  } else {
    rows = await sql`SELECT email, name, created_at FROM players WHERE email = ${email}`;
    if (!rows.length) throw new HttpError(404, "We couldn't find you. Please sign up again.");
  }
  return json(await playerBundle(rows[0]));
});
