// Automated tests for the API functions. Run with:  npm test
// They use PGlite (a small Postgres that runs inside Node) in place of Neon,
// so no accounts or internet are needed.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { setDbForTests } from '../lib/db.js';
import * as player from '../api/player.js';
import * as tick from '../api/tick.js';
import * as progress from '../api/leader/progress.js';
import * as exportCsv from '../api/leader/export.js';
import * as items from '../api/leader/items.js';

process.env.CLASS_CODE = 'Knights27';

before(async () => {
  const pg = new PGlite();
  await pg.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  // Same shape as Neon's sql`...` and sql.query(text, params).
  const fake = async (strings, ...values) => {
    const text = strings.reduce((acc, s, i) => acc + `$${i}` + s);
    return (await pg.query(text, values)).rows;
  };
  fake.query = async (text, params = []) => (await pg.query(text, params)).rows;
  setDbForTests(fake);
});

const post = (fn, body, headers = {}) =>
  fn(new Request('http://x/api', { method: 'POST', headers, body: JSON.stringify(body) }));
const call = (fn, method, body, leader = 'Coach@GKRFC.com') =>
  fn(new Request('http://x/api', {
    method,
    headers: leader ? { 'x-leader-email': leader } : {},
    body: body ? JSON.stringify(body) : undefined,
  }));

test('class code is checked (ignoring capitals and spaces)', async () => {
  assert.equal((await post(player.POST, { code: 'wrong' })).status, 401);
  assert.equal((await post(player.POST, {})).status, 401);
  assert.equal((await post(player.POST, { code: ' knights27 ' })).status, 200);
});

test('player sign-up, return visit, tick and untick', async () => {
  let r = await post(player.POST, { code: 'Knights27', name: '  Sam   Taylor ', email: 'Sam@Example.com' });
  assert.equal(r.status, 200);
  let b = await r.json();
  assert.equal(b.player.name, 'Sam Taylor');
  assert.equal(b.player.email, 'sam@example.com');
  assert.ok(!Number.isNaN(new Date(b.player.created_at).getTime()), 'sign-up date is returned');
  assert.equal(b.items.length, 25);
  assert.deepEqual(Object.keys(b.ticks), ['practice'], 'first practice starts ticked for new players');

  // Signing up again (same email) keeps their ticks and doesn't re-tick practice.
  await post(tick.POST, { code: 'Knights27', email: 'sam@example.com', itemId: 'practice', done: false });
  b = await (await post(player.POST, { code: 'Knights27', name: 'Sam Taylor', email: 'sam@example.com' })).json();
  assert.deepEqual(b.ticks, {});
  assert.deepEqual(b.classmates, [{ name: 'Sam T.', knight: false }]);

  r = await post(player.POST, { code: 'Knights27', email: 'nobody@example.com' });
  assert.equal(r.status, 404);

  assert.equal((await post(tick.POST, { code: 'nope', email: 'sam@example.com', itemId: 'dues', done: true })).status, 401);
  assert.equal((await post(tick.POST, { code: 'Knights27', email: 'sam@example.com', itemId: 'tip-watch', done: true })).status, 404);
  assert.equal((await post(tick.POST, { code: 'Knights27', email: 'sam@example.com', itemId: 'made-up', done: true })).status, 404);

  r = await post(tick.POST, { code: 'Knights27', email: 'sam@example.com', itemId: 'firstmatch', done: true });
  assert.equal(r.status, 200);
  assert.ok((await r.json()).ticks.firstmatch);
  await post(tick.POST, { code: 'Knights27', email: 'sam@example.com', itemId: 'dues', done: true });
  r = await post(tick.POST, { code: 'Knights27', email: 'sam@example.com', itemId: 'dues', done: false });
  assert.deepEqual(Object.keys((await r.json()).ticks), ['firstmatch']);

  b = await (await post(player.POST, { code: 'Knights27', email: 'SAM@example.com' })).json();
  assert.deepEqual(b.classmates, [{ name: 'Sam T.', knight: true }]);
  assert.ok(!JSON.stringify(b.classmates).includes('@'), 'classmates never include emails');
});

test('leader calls need an @gkrfc.com email', async () => {
  assert.equal((await call(progress.GET, 'GET', null, null)).status, 401);
  assert.equal((await call(progress.GET, 'GET', null, 'not an email')).status, 400);
  assert.equal((await call(progress.GET, 'GET', null, 'someone@gmail.com')).status, 403);
  assert.equal((await call(exportCsv.GET, 'GET', null, 'someone@gmail.com')).status, 403);
  assert.equal((await call(items.GET, 'GET', null, 'someone@gmail.com')).status, 403);
  assert.equal((await call(items.GET, 'GET', null, 'coach@gkrfc.com.evil.net')).status, 403, 'look-alike domains refused');
  assert.equal((await call(items.GET, 'GET', null, 'coach@notgkrfc.com')).status, 403);
  assert.equal((await call(items.POST, 'POST', { text: 'x', phase: 'p', category: 'kit' }, 'someone@gmail.com')).status, 403);
  const r = await call(progress.GET, 'GET');
  assert.equal(r.status, 200);
  const b = await r.json();
  assert.equal(b.me, 'coach@gkrfc.com');
  assert.equal(b.players.length, 1);
  assert.ok(b.players[0].ticks.firstmatch);
});

test('CSV download', async () => {
  await post(player.POST, { code: 'Knights27', name: '=HYPERLINK("x")', email: 'trick@example.com' });
  const r = await call(exportCsv.GET, 'GET');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-disposition'), /attachment; filename="gotham-onboarding-/);
  const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(await r.arrayBuffer());
  assert.ok(text.startsWith('\uFEFF'), 'starts with the UTF-8 marker Excel needs');
  const lines = text.slice(1).trim().split('\r\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^"Name","Email","Joined","Last active","Rank","Match-ready %","Come to your first practice"/);
  assert.match(lines[1], /^"Sam Taylor","sam@example.com",.*"Knight","13"/);  // 1 of 8 required to-dos
  assert.match(lines[2], /^"'=HYPERLINK\(""x""\)"/, 'formula-looking names are defused');
});

test('to-do editor: add, reword, hide, reorder', async () => {
  let r = await call(items.POST, 'POST', { text: 'Buy a scrum cap', phase: 'Phase 2 · Learning the game and your role', category: 'kit', link1_url: 'javascript:alert(1)' });
  assert.equal(r.status, 400, 'non-web links are refused');
  r = await call(items.POST, 'POST', { text: 'Buy a scrum cap!', phase: 'Phase 2 · Learning the game and your role', category: 'kit', link1_url: 'https://example.com/cap' });
  assert.equal(r.status, 201);
  let b = await r.json();
  assert.equal(b.id, 'buy-a-scrum-cap');
  const added = b.items.find((i) => i.id === 'buy-a-scrum-cap');
  assert.equal(added.link1_label, 'Open');
  assert.equal(added.position, 230);
  r = await call(items.POST, 'POST', { text: 'Buy a scrum cap', phase: 'P', category: 'kit' });
  assert.equal((await r.json()).id, 'buy-a-scrum-cap-2', 'ids never clash');

  r = await call(items.PATCH, 'PATCH', { id: 'dues', text: 'Pay your dues ($250)' });
  b = await r.json();
  const dues = b.items.find((i) => i.id === 'dues');
  assert.equal(dues.text, 'Pay your dues ($250)');
  assert.equal(dues.required, true, 'fields not sent are kept');
  assert.equal(dues.milestone, true);

  await call(items.PATCH, 'PATCH', { id: 'shorts', hidden: true });
  let pb = await (await post(player.POST, { code: 'Knights27', email: 'sam@example.com' })).json();
  assert.ok(!pb.items.some((i) => i.id === 'shorts'), 'hidden items are not shown to players');
  assert.equal((await post(tick.POST, { code: 'Knights27', email: 'sam@example.com', itemId: 'shorts', done: true })).status, 404);

  const all = (await (await call(items.GET, 'GET')).json()).items.map((i) => i.id);
  assert.equal((await call(items.PUT, 'PUT', { order: all.slice(1) })).status, 409);
  const flipped = [all[1], all[0], ...all.slice(2)];
  b = await (await call(items.PUT, 'PUT', { order: flipped })).json();
  assert.deepEqual(b.items.map((i) => i.id), flipped);
  assert.equal((await call(items.PATCH, 'PATCH', { id: 'nope', text: 'x' })).status, 404);
});
