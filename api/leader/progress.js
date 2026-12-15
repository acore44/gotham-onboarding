// GET /api/leader/progress   (leaders only)
// Every player, every item, and who ticked what and when.
import { requireLeader } from '../../lib/auth.js';
import { handle, json } from '../../lib/http.js';
import { loadProgress } from '../../lib/data.js';

export const GET = handle(async (request) => {
  const me = await requireLeader(request);
  return json({ me, ...(await loadProgress()) });
});
