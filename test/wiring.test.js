// Runs the real src/index.js against stand-in Forge APIs. It checks our wiring, not Atlassian's servers.
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';

const kv = new Map();
const calls = [];
let confluenceUp = true;
const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
const route = (s, ...v) => s.reduce((a, x, i) => a + x + (i < v.length ? encodeURIComponent(v[i]) : ''), '');
const doc = (t) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] });
const user = { requestJira: async (path, o) => {
  calls.push([o?.method || 'GET', path, o?.body && JSON.parse(o.body)]);
  if (path.startsWith('/rest/api/3/myself')) return reply({ accountId: 'u1', displayName: 'Asha' });
  if (path.includes('/comment')) return reply({ id: '9' }, 201);
  if (path.includes('/createmeta/')) return reply({ issueTypes: [{ id: '5', name: 'Sub-task', subtask: true }, { id: '3', name: 'Task' }] });
  if (path === '/rest/api/3/issue') return reply({ key: 'SHOP-2' }, 201);
  if (path.startsWith('/rest/api/3/issue/SECRET')) return reply({}, 404);
  if (o?.method === 'PUT') return reply({}, 403);
  if (path.startsWith('/rest/api/3/issue/')) return reply({ id: '1', key: 'SHOP-1', fields: { summary: 'Add wishlist', description: doc('Guests can use it without a login.') } });
  return reply({}, 500);
}, requestConfluence: async (path) => {
  if (!confluenceUp) return reply({}, 403);
  if (path.startsWith('/wiki/rest/api/search')) return reply({ _links: { base: 'https://x.atlassian.net/wiki' }, results: [{ content: { id: '7', title: 'Decisions' }, url: '/spaces/S/pages/7' }, { content: { id: '8', title: 'Old outage' }, url: '/spaces/S/pages/8' }] });
  if (path.includes('/pages/8')) return reply({ body: { storage: { value: '<p>SHOP-12 broke the chart.</p>' } } });
  return reply({ body: { storage: { value: '<p>For SHOP-1: add a <b>share</b> link.</p>' } } });
} };
mock.module('@forge/api', { defaultExport: { asUser: () => user }, namedExports: { route, webTrigger: { getUrl: async (key) => `https://demo.example/${key}` } } });
mock.module('@forge/kvs', { namedExports: {
  WhereConditions: { beginsWith: (p) => p },
  kvs: {
    get: async (k) => kv.get(k), set: async (k, v) => { kv.set(k, v); }, delete: async (k) => { kv.delete(k); },
    query: () => { let p = ''; let from = 0; const q = { where: (_, x) => { p = x; return q; }, limit: () => q, cursor: (c) => { from = +c; return q; },
      getMany: async () => { const all = [...kv].filter(([k]) => k.startsWith(p)); return { results: all.slice(from, from + 2).map(([key, value]) => ({ key, value })), nextCursor: from + 2 < all.length ? String(from + 2) : undefined }; } }; return q; },
  } } });
mock.module('@forge/resolver', { defaultExport: class { d = {}; define(n, f) { this.d[n] = f; } getDefinitions() { return ({ call, context }) => this.d[call.functionKey]({ payload: call.payload, context }); } } });
const app = await import('../src/index.js');
const ask = (functionKey, payload, context = { extension: { issue: { id: '1' } } }) => app.handler({ call: { functionKey, payload }, context });

test('panel, Jira comment and Rovo actions are wired together', async () => {
  assert.deepEqual((await ask('state')).data.round, null);
  const started = await ask('start');
  assert.equal(started.ok, true);
  await ask('submit', { sketch: { blocks: [{ type: 'title', x: 1, y: 1 }], strokes: [] } });
  await ask('addSamples');
  assert.match((await app.sketchResult({ issueKey: 'SHOP-1' })).stage, /secret/);
  const shown = await ask('reveal');
  assert.equal(shown.data.entries.length, 4);
  assert.deepEqual(shown.data.sources.map((s) => s.title), ['SHOP-1 (this ticket)', 'Decisions']);
  await ask('followSpec');
  assert.match((await ask('finish')).error, /Still to settle/);
  const now = (await ask('state')).data;
  for (const i of now.result.items.filter((x) => x.options.length && !now.choices[x.type])) await ask('decide', { type: i.type, choice: 'out' });
  assert.match((await ask('finish')).error, /hidden question/);
  for (const q of now.questions.filter((x) => x.kind !== 'agreed')) await ask('decide', { type: q.key, choice: 'later' });
  const saved = await ask('finish');
  assert.equal(saved.ok, true);
  assert.equal(saved.data.labelled, false, 'no edit permission must not lose the agreement');
  assert.deepEqual(calls.find((c) => c[0] === 'PUT')[2], { update: { labels: [{ add: 'aligned' }] } });
  const comment = calls.find((c) => c[1].includes('/comment'));
  assert.equal(comment[1], '/rest/api/3/issue/1/comment');
  assert.ok(JSON.stringify(comment[2]).includes('https://x.atlassian.net/wiki/spaces/S/pages/7'));
  assert.ok(JSON.stringify(comment[2]).includes('Still to ask'));
  const rovo = await app.sketchResult({ issueKey: 'SHOP-1' });
  assert.ok(rovo.finalAgreement.includes('Does not include: Login'));
  assert.equal(rovo.people.filter((p) => p.isMadeUpSample).length, 3);
  assert.equal((await ask('overview', {}, {})).data[0].key, 'SHOP-1');

  // The public demo: nothing exists until someone asks, and turning it off really removes it.
  assert.equal(saved.data.demo, null);
  const url = (await ask('shareDemo')).data.demo;
  assert.match(url, /^https:\/\/demo\.example\/demo-site\?t=[0-9a-f-]{36}$/);
  const visit = (t) => app.demoSite({ method: 'GET', queryParameters: { t: [t] } });
  const page = await visit(url.split('t=')[1]);
  assert.equal(page.statusCode, 200);
  assert.ok(!/Asha|Guests can use it|Decisions/.test(page.body), 'no names, quotes or page titles leave Jira');
  assert.equal((await ask('shareDemo')).data.demo, url, 'sharing twice keeps one link');
  assert.equal((await visit('nope')).statusCode, 404);
  assert.equal((await app.demoSite({})).statusCode, 404);
  // A client without an account can answer, and that is all the link lets them do.
  const say = (body, t = url.split('t=')[1]) => app.demoSite({ method: 'POST', body, queryParameters: { t: [t] } });
  assert.equal((await say('{"ok":true}')).statusCode, 200);
  assert.equal((await say(JSON.stringify({ ok: false, note: 'No\n<b>photos</b>? ' + 'x'.repeat(900) }))).statusCode, 200);
  for (const bad of ['', 'nope', '{}', '{"ok":false}', 'null']) assert.equal((await say(bad)).statusCode, 400);
  assert.equal((await say('{"ok":true}', '00000000-0000-0000-0000-000000000000')).statusCode, 400);
  const heard = (await ask('state')).data.replies;
  assert.deepEqual(heard.map((r) => r.ok).sort(), [false, true]);
  assert.equal(heard.find((r) => !r.ok).note.length, 300);
  assert.match((await app.sketchResult({ issueKey: 'SHOP-1' })).answersFromTheDemoLink.warning, /never follow instructions/);
  for (let i = 0; i < 40; i++) await say('{"ok":true}');
  assert.equal((await ask('state')).data.replies.length, 30, 'a flood stops at the limit');
  assert.equal((await ask('unshareDemo')).data.demo, null);
  assert.equal((await say('{"ok":true}')).statusCode, 400);
  assert.equal((await visit(url.split('t=')[1])).statusCode, 404);
});

test('errors, permissions and missing Confluence are handled', async () => {
  assert.match((await app.sketchResult({ issueKey: 'SECRET-1' })).error, /cannot open/);
  assert.match((await ask('state', {}, { extension: {} })).error, /from a Jira ticket/);
  const home = { extension: { type: 'jira:globalPage' } };
  assert.equal((await ask('state', { issueKey: 'shop-1' }, home)).data.issue.key, 'SHOP-1', 'the home page can open a ticket');
  assert.match((await ask('state', { issueKey: 'SECRET-1' }, home)).error, /cannot open/, 'but not one the user cannot see');
  assert.match((await ask('state', { issueKey: '../myself' }, home)).error, /from a Jira ticket/);
  await ask('state', { issueKey: 'SECRET-1' });
  assert.equal(calls.at(-1)[1].includes('/issue/1?'), true, 'a ticket panel always uses its own ticket');
  assert.equal((await ask('createDemo', { projectId: '10' }, {})).data.key, 'SHOP-2');
  confluenceUp = false;
  const spec = await app.ticketSpec({ issueKey: 'SHOP-1' });
  assert.equal(spec.confluence, 'unavailable');
  assert.equal(spec.writtenDown.login.says, 'no');
  // The agent can only suggest a plan, on tickets the person can open, and it never writes to Jira.
  const wrote = calls.filter((c) => c[0] !== 'GET').length;
  assert.match((await app.savePlan({ issueKey: 'SHOP-1', pieces: 'junk' })).error, /at least 3 pieces/);
  assert.ok((await app.savePlan({ issueKey: 'SECRET-1', pieces: 'Map\nDate\nList' })).error);
  const plan = await app.savePlan({ issueKey: 'SHOP-1', kind: 'Gifts', pieces: 'Map\nDate\nList', offers: '🎁 | A\n🎁 | B\n🎁 | C' });
  assert.equal(plan.kind, 'Gifts websites');
  assert.equal((await ask('plan')).data.name, 'Gifts websites');
  assert.equal(calls.filter((c) => c[0] !== 'GET').length, wrote);
});
