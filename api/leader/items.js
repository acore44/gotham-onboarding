// /api/leader/items   (leaders only) - the to-do editor.
//   GET                          -> every item, hidden ones included
//   POST  { item fields }        -> add a new item (gets a permanent id)
//   PATCH { id, ...fields }      -> reword / change / hide / unhide an item
//   PUT   { order: [ids...] }    -> save a new order
import { db } from '../../lib/db.js';
import { requireLeader } from '../../lib/auth.js';
import { handle, json, readBody, cleanText, cleanUrl, HttpError } from '../../lib/http.js';
import { allItems } from '../../lib/data.js';

const CATEGORIES = ['setup', 'kit', 'skill', 'know', 'connect', 'match'];

function validate(src, kind) {
  const item = {
    text: cleanText(src.text, 'Wording', 300),
    phase: cleanText(src.phase, 'Phase', 80),
    category: src.category,
    required: kind === 'task' && src.required === true,
    milestone: kind === 'task' && src.milestone === true,
    hidden: src.hidden === true,
    link1_url: null, link1_label: null, link2_url: null, link2_label: null,
  };
  if (!CATEGORIES.includes(item.category)) throw new HttpError(400, 'Pick a category.');
  if (kind === 'task') {
    for (const n of [1, 2]) {
      const url = cleanUrl(src[`link${n}_url`], `Link ${n}`);
      if (url) {
        item[`link${n}_url`] = url;
        item[`link${n}_label`] = src[`link${n}_label`] ? cleanText(src[`link${n}_label`], `Link ${n} button text`, 30) : 'Open';
      }
    }
  }
  return item;
}

async function newId(text) {
  const sql = db();
  const base = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'item';
  const taken = new Set((await sql`SELECT id FROM items WHERE id = ${base} OR id LIKE ${base + '-%'}`).map((r) => r.id));
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

export const GET = handle(async (request) => {
  await requireLeader(request);
  return json({ items: await allItems() });
});

export const POST = handle(async (request) => {
  await requireLeader(request);
  const body = await readBody(request);
  const kind = body.kind === 'tip' ? 'tip' : 'task';
  const i = validate(body, kind);
  const id = await newId(i.text);
  const sql = db();
  await sql`
    INSERT INTO items (id, position, hidden, kind, phase, text, category, required, milestone,
                       link1_url, link1_label, link2_url, link2_label)
    VALUES (${id}, (SELECT COALESCE(MAX(position), 0) + 10 FROM items), ${i.hidden}, ${kind},
            ${i.phase}, ${i.text}, ${i.category}, ${i.required}, ${i.milestone},
            ${i.link1_url}, ${i.link1_label}, ${i.link2_url}, ${i.link2_label})`;
  return json({ id, items: await allItems() }, 201);
});

export const PATCH = handle(async (request) => {
  await requireLeader(request);
  const body = await readBody(request);
  const sql = db();
  const [old] = await sql`SELECT * FROM items WHERE id = ${String(body.id ?? '')}`;
  if (!old) throw new HttpError(404, 'That to-do no longer exists.');
  // Start from what's saved, then apply only the fields that were sent.
  const i = validate({ ...old, ...body }, old.kind);
  await sql`
    UPDATE items SET hidden = ${i.hidden}, phase = ${i.phase}, text = ${i.text},
           category = ${i.category}, required = ${i.required}, milestone = ${i.milestone},
           link1_url = ${i.link1_url}, link1_label = ${i.link1_label},
           link2_url = ${i.link2_url}, link2_label = ${i.link2_label}, updated_at = now()
     WHERE id = ${old.id}`;
  return json({ items: await allItems() });
});

export const PUT = handle(async (request) => {
  await requireLeader(request);
  const body = await readBody(request);
  const order = body.order;
  if (!Array.isArray(order) || !order.length || !order.every((x) => typeof x === 'string')
      || new Set(order).size !== order.length) {
    throw new HttpError(400, 'order must be a list of item ids.');
  }
  const sql = db();
  const existing = (await sql`SELECT id FROM items`).map((r) => r.id);
  if (existing.length !== order.length || !existing.every((id) => order.includes(id))) {
    throw new HttpError(409, 'The list changed while you were editing. Reload and try again.');
  }
  // One statement: item n in the list gets position n*10.
  await sql`
    UPDATE items SET position = t.n * 10, updated_at = now()
      FROM unnest(${order}::text[]) WITH ORDINALITY AS t(id, n)
     WHERE items.id = t.id`;
  return json({ items: await allItems() });
});
