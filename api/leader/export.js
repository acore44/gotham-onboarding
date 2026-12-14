// GET /api/leader/export   (leaders only)
// Downloads a spreadsheet (CSV): one row per player, one column per to-do,
// holding the date it was ticked (blank = not done yet).
import { requireLeader } from '../../lib/auth.js';
import { handle } from '../../lib/http.js';
import { loadProgress } from '../../lib/data.js';

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Quotes each cell, and stops spreadsheet apps treating a name like
// "=SUM(...)" as a formula.
function cell(value) {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export const GET = handle(async (request) => {
  await requireLeader(request);
  const { items, players } = await loadProgress();
  const tasks = items.filter((i) => i.kind === 'task');
  const required = tasks.filter((i) => i.required && !i.hidden);

  const header = ['Name', 'Email', 'Joined', 'Last active', 'Rank', 'Match-ready %',
    ...tasks.map((i) => (i.hidden ? `${i.text} (hidden)` : i.text))];
  const rows = players.map((p) => {
    const dates = Object.values(p.ticks).map((d) => new Date(d).getTime());
    const last = Math.max(new Date(p.created_at).getTime(), ...dates);
    const pct = required.length
      ? Math.round((100 * required.filter((i) => p.ticks[i.id]).length) / required.length) : 0;
    return [p.name, p.email, day(p.created_at), day(last),
      p.ticks.firstmatch ? 'Knight' : 'Squire', pct, ...tasks.map((i) => day(p.ticks[i.id]))];
  });

  const csv = [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response('﻿' + csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="gotham-onboarding-${stamp}.csv"`,
      'cache-control': 'no-store',
    },
  });
});
