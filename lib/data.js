// Database reads shared by several API functions.
import { db } from './db.js';

const ITEM_COLUMNS = `id, position, hidden, kind, phase, text, category, required, milestone,
  link1_url, link1_label, link2_url, link2_label`;

export async function allItems() {
  const sql = db();
  return sql.query(`SELECT ${ITEM_COLUMNS} FROM items ORDER BY position, id`);
}

export async function visibleItems() {
  const sql = db();
  return sql.query(`SELECT ${ITEM_COLUMNS} FROM items WHERE NOT hidden ORDER BY position, id`);
}

// "Sam Taylor" -> "Sam T." Players only ever see classmates this way.
export function shortName(name) {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length < 2) return parts[0] || '';
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

// Everything the player screen needs, in one go.
export async function playerBundle(player) {
  const sql = db();
  const [items, tickRows, mates] = await Promise.all([
    visibleItems(),
    sql`SELECT item_id, ticked_at FROM progress WHERE player_email = ${player.email}`,
    sql`SELECT p.name,
               EXISTS (SELECT 1 FROM progress g WHERE g.player_email = p.email AND g.item_id = 'firstmatch') AS knight
          FROM players p ORDER BY p.created_at, p.email`,
  ]);
  return {
    player: { name: player.name, email: player.email, created_at: player.created_at },
    items,
    ticks: Object.fromEntries(tickRows.map((r) => [r.item_id, r.ticked_at])),
    classmates: mates.map((m) => ({ name: shortName(m.name), knight: m.knight })),
  };
}

// Everyone's progress, for the leadership view and the CSV.
export async function loadProgress() {
  const sql = db();
  const [items, players, ticks] = await Promise.all([
    allItems(),
    sql`SELECT email, name, created_at FROM players ORDER BY created_at, email`,
    sql`SELECT player_email, item_id, ticked_at FROM progress`,
  ]);
  const byEmail = new Map(players.map((p) => [p.email, { ...p, ticks: {} }]));
  for (const t of ticks) {
    const p = byEmail.get(t.player_email);
    if (p) p.ticks[t.item_id] = t.ticked_at;
  }
  return { items, players: [...byEmail.values()] };
}
