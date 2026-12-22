import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKS, blockOf, cleanSketch, placeBlock, zoneOf } from '../src/core/blocks.js';
import { readSpec, htmlToText, adfToText, sameTopic } from '../src/core/spec.js';
import { agreement, compare, buildAgreed, settleSketch } from '../src/core/match.js';
import { ghostOf, layOut } from '../src/core/ghost.js';
import { BLOCKS as ALL } from '../src/core/blocks.js';
import { cleanAnswers, compareAnswers, questionsFor, readHints } from '../src/core/questions.js';
import { buildBrief } from '../src/core/brief.js';
import { createRounds } from '../src/core/rounds.js';
import { ticketFrom } from '../src/core/idea.js';
import { cleanPlan } from '../src/core/plan.js';
import { inferSpec, kindOf, KINDS } from '../src/core/kinds.js';
import { buildSite, nounOf, siteModel, siteTitle } from '../src/core/site.js';

const src = (text) => [{ title: 'T', text }];
const entry = (id, ...types) => ({ id, name: id, at: 1, sketch: { blocks: types.map((t, i) => placeBlock(t, 10, i * 60, `b${i}`)), strokes: [] } });

test('one shared word does not make a page part of the spec', () => {
  const ticket = 'Add an orders dashboard for the client';
  assert.equal(sameTopic(ticket, 'Mac VPN Setup - Azure P2s OpenVPN client setup'), false);
  assert.equal(sameTopic(ticket, 'Orders are getting duplicated - postmortem report'), false);
  assert.equal(sameTopic(ticket, 'Order dashboard: client kickoff notes'), true);
});

test('spec reads yes, no and contradictions', () => {
  const says = (t, type) => readSpec(src(t))[type]?.says;
  assert.equal(says('Shoppers can share the list.', 'share'), 'yes');
  assert.equal(says('It must work without a login.', 'login'), 'no');
  assert.equal(says('Login is not required.', 'login'), 'no');
  // People type quickly, so a missing apostrophe must not turn a no into a yes.
  for (const t of ['I dont want login', 'pls dont add a login', 'login isnt needed', 'users wont need a login', 'skip the login', 'cant have login']) assert.equal(says(t, 'login'), 'no', t);
  for (const t of ['I want login', 'login is a must', 'they cant order without a login page, so add search']) assert.ok(says(t, 'login'), t);
  assert.equal(says('No login, but add a share link', 'share'), 'yes');
  assert.equal(says('No login, but add a share link', 'login'), 'no');
  assert.equal(says('Add login.\nNo login please.', 'login'), 'unclear');
  assert.equal(says('Build a wishlist', 'list'), undefined);
  assert.equal(says('Not sure yet. Add search', 'search'), 'yes');
});

test('text extraction', () => {
  assert.equal(htmlToText('<p>A &amp; B</p><p>C</p>'), 'A & B\nC');
  assert.equal(adfToText({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hi' }] }] }).trim(), 'hi');
});

test('sketches are cleaned', () => {
  const s = cleanSketch({ blocks: [{ type: 'evil' }, { type: 'heart', x: 9999, y: -5, extra: 1 }], strokes: [[1, 2, 3], [1, 2, 3, 'x', 9]] });
  assert.deepEqual(s.blocks, [{ id: 'b0', type: 'heart', x: 316, y: 0 }]);
  assert.deepEqual(s.strokes, [[1, 2, 3, 0]]);
  assert.deepEqual(cleanSketch(null), { blocks: [], strokes: [] });
});

test('comparison kinds and score', () => {
  const spec = readSpec(src('No login. Add a share link.'));
  const { score, items } = compare([entry('a', 'title', 'login'), entry('b', 'title', 'heart')], spec);
  const kind = Object.fromEntries(items.map((i) => [i.type, i.kind]));
  assert.deepEqual(kind, { login: 'against-spec', share: 'nobody', heart: 'split', title: 'agreed' });
  assert.equal(score, 33);
  assert.equal(compare([entry('a', 'title'), entry('b', 'title')]).score, 100);
});

test('agreed drawing follows decisions', () => {
  const es = [entry('a', 'title', 'login'), entry('b', 'title', 'heart')];
  const { items } = compare(es, readSpec(src('Add a share link.')));
  const d = buildAgreed(es, items, { login: 'out', heart: 'in', share: 'in' });
  assert.deepEqual(d.blocks.map((b) => b.type).sort(), ['heart', 'share', 'title']);
  const p = [entry('a', 'title'), { ...entry('b', 'title'), sketch: { blocks: [placeBlock('title', 0, 440, 'b0')], strokes: [] } }];
  const r = compare(p);
  assert.equal(r.items[0].kind, 'placement');
  assert.equal(zoneOf(buildAgreed(p, r.items, { title: 'middle' }).blocks[0]), 'middle');
});

function setup() {
  const m = new Map();
  const comments = [];
  const labels = [];
  let t = 1000;
  const store = {
    get: async (k) => structuredClone(m.get(k)), set: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async (k) => { m.delete(k); },
    list: async (p) => [...m].filter(([k]) => k.startsWith(p)).map(([, v]) => structuredClone(v)),
  };
  const jira = {
    denied: false,
    async getIssue() { if (this.denied) throw new Error('404'); return { id: '1', key: 'S-1', summary: 'Wishlist' }; },
    getSources: async () => ({ sources: src('Save items. No login. Share with family.'), confluence: 'ok' }),
    setAligned: async (_, on) => { labels.push(on); return true; },
    addComment: async (_, c) => { comments.push(c); },
  };
  return { rounds: createRounds({ store, jira, now: () => ++t }), comments, labels, jira, m };
}
const A = { id: 'a', name: 'Asha' };
const B = { id: 'b', name: 'Ben' };
const C = { id: 'c', name: 'Cat' };
const draw = (...t) => ({ blocks: t.map((type, i) => ({ type, x: 0, y: i * 50 })), strokes: [] });

test('full round: secret until reveal, then settled and saved once', async () => {
  const { rounds, comments, labels, m } = setup();
  await rounds.start(A, '1');
  await assert.rejects(rounds.submit(A, '1', draw()), /at least one component/);
  await rounds.submit(A, '1', draw('title', 'heart'));
  await assert.rejects(rounds.reveal(A, '1'), /two wireframes/);
  await rounds.submit(B, '1', draw('title', 'login'));
  const hidden = await rounds.state(A, '1');
  assert.equal(hidden.entries, undefined);
  assert.equal(hidden.ghost, undefined);
  assert.equal(hidden.people.length, 2);
  assert.ok(!JSON.stringify(hidden).includes('login'));
  await assert.rejects(rounds.reveal(C, '1'), /Only people/);
  const open = await rounds.reveal(B, '1');
  assert.equal(open.entries.length, 2);
  await assert.rejects(rounds.submit(C, '1', draw('title')), /no longer/);
  await assert.rejects(rounds.finish(A, '1'), /Still to settle/);
  await assert.rejects(rounds.decide(A, '1', 'title', 'out'), /not available/);
  for (const i of open.result.items.filter((x) => x.options.length)) await rounds.decide(A, '1', i.type, i.type === 'login' ? 'out' : 'in');
  const done = await rounds.finish(A, '1');
  await rounds.finish(A, '1');
  assert.equal(comments.length, 1);
  assert.ok(done.criteria.some((c) => c.text === 'Does not include: Login'));
  assert.ok(done.agreed.blocks.some((b) => b.type === 'share'));
  await assert.rejects(rounds.saveBuild(A, '1', { image: 'javascript:alert(1)' }), /could not be used/);
  const b = await rounds.saveBuild(A, '1', { image: 'data:image/jpeg;base64,AAAA', marks: { share: true, nope: true } });
  assert.deepEqual(b.build.marks, { share: true });
  assert.ok(m.size > 0);
  await rounds.start(A, '1');
  assert.deepEqual(labels, [true, false]);
});

test('the ghost draws only what the spec says and spots shared mistakes', () => {
  const spec = readSpec(src('No login. Add a share link. Add chat.\nNo chat.'));
  const team = [entry('a', 'title', 'login'), entry('b', 'title', 'login')];
  const g = ghostOf(team, spec);
  assert.deepEqual(Object.fromEntries(g.sketch.blocks.map((b) => [b.type, b.says])), { login: 'no', share: 'yes', chat: 'unclear' });
  assert.equal(agreement(team), 100);
  assert.equal(g.score, 0);
  assert.deepEqual(g.blindSpots.map((b) => b.type), ['login', 'share']);
  assert.equal(ghostOf([entry('a', 'share')], spec).score, 100);
  const quiet = ghostOf(team, {});
  assert.deepEqual([quiet.score, quiet.sketch.blocks, quiet.blindSpots], [null, [], []]);
});

test('a spec with too many pieces lists the rest instead of stacking them', () => {
  const types = BLOCKS.map((b) => b.type);
  const { blocks, leftOut } = layOut(types);
  assert.equal(blocks.length + leftOut.length, types.length);
  assert.ok(leftOut.length > 0);
  for (const a of blocks) for (const b of blocks) {
    if (a === b) continue;
    const [A, B] = [blockOf(a.type), blockOf(b.type)];
    assert.ok(a.x + A.w <= b.x || b.x + B.w <= a.x || a.y + A.h <= b.y || b.y + B.h <= a.y, `${a.type} overlaps ${b.type}`);
  }
});

const wf = (...types) => ({ blocks: types.map((t, i) => placeBlock(t, 0, i, `b${i}`)), strokes: [] });

test('components raise their own questions, and only valid answers are kept', () => {
  assert.deepEqual(questionsFor(wf('title', 'list', 'price')).map((q) => q.type), ['price', 'list']);
  assert.equal(questionsFor(wf(...ALL.map((b) => b.type))).length, 3);
  assert.deepEqual(cleanAnswers(wf('list', 'price'), { list: 'o1', price: 'hack', chart: 'o0' }), { list: 'o1' });
  assert.deepEqual(readHints(src('The list shows the newest 20 first. Add a price.')).list.quote, 'The list shows the newest 20 first.');
  assert.equal(readHints(src('Add a list.')).list, undefined);
  const e = (id, answers) => ({ id, answers });
  const kinds = (...es) => compareAnswers(es, {}).map((q) => [q.type, q.kind]);
  assert.deepEqual(kinds(e('a', { list: 'o0', price: 'o0' }), e('b', { list: 'o0', price: 'o1', chart: 'o2' })), [['price', 'split'], ['chart', 'single'], ['list', 'agreed']]);
  assert.deepEqual(kinds(e('a', { list: 'unsure' }), e('b', { list: 'unsure' })), [['list', 'split']]);
});

test('a client joins without an account and hidden questions must be settled', async () => {
  const { rounds, comments } = setup();
  await rounds.start(A, '1');
  await rounds.submit(A, '1', draw('list', 'price'), { list: 'o0', price: 'o0' });
  await assert.rejects(rounds.submitGuest(C, '1', { name: 'X', sketch: draw('list') }), /Only people/);
  await assert.rejects(rounds.submitGuest(A, '1', { name: '  ', sketch: draw('list') }), /name/);
  const lobby = await rounds.submitGuest(A, '1', { name: 'Mr Rao', sketch: draw('list', 'chart'), answers: { list: 'o1', chart: 'o0' } });
  assert.deepEqual(lobby.people.map((p) => [p.name, p.guest]), [['Asha', false], ['Mr Rao (client)', true]]);
  assert.ok(!JSON.stringify(lobby).includes('chart'));
  const r = await rounds.reveal(A, '1');
  assert.deepEqual(r.questions.map((q) => [q.type, q.kind]), [['price', 'single'], ['chart', 'single'], ['list', 'split']]);
  for (const i of r.result.items.filter((x) => x.options.length)) await rounds.decide(A, '1', i.type, i.type === 'chart' ? 'out' : i.options[0]);
  await assert.rejects(rounds.finish(A, '1'), /2 hidden questions/);
  await assert.rejects(rounds.decide(A, '1', 'q-list', 'o9'), /not available/);
  await rounds.decide(A, '1', 'q-list', 'o1');
  await assert.rejects(rounds.parkQuestions(C, '1'), /Only people/);
  const parked = (await rounds.parkQuestions(A, '1')).choices;
  // Keeps the answer already given, parks the open one, and skips the chart that was left out.
  assert.deepEqual(Object.entries(parked).filter(([k]) => k.startsWith('q-')).sort(), [['q-list', 'o1'], ['q-price', 'later']]);
  const done = await rounds.finish(A, '1');
  const texts = done.criteria.map((c) => `${c.open ? 'OPEN ' : ''}${c.text}`);
  assert.ok(texts.some((t) => t.endsWith('All of them.')));
  assert.ok(texts.some((t) => t.startsWith('OPEN A price changes')));
  assert.ok(!texts.some((t) => t.includes('fresh are the numbers')), 'questions about dropped components are dropped');
  assert.equal(comments[0].criteria.length, done.criteria.length);
  const b = await rounds.saveBuild(A, '1', { image: 'data:image/jpeg;base64,AAAA', marks: { 'q-list': true, 'q-price': true } });
  assert.deepEqual(b.build.marks, { 'q-list': true });
});

test('follow the spec settles only what the spec answers', async () => {
  const { rounds } = setup();
  await rounds.start(A, '1');
  await rounds.submit(A, '1', draw('title', 'login', 'chat'));
  await rounds.submit(B, '1', draw('title', 'heart'));
  await rounds.reveal(A, '1');
  await rounds.decide(A, '1', 'heart', 'out');
  await assert.rejects(rounds.followSpec(C, '1'), /Only people/);
  const s = await rounds.followSpec(A, '1');
  assert.deepEqual(s.choices, { heart: 'out', login: 'out', share: 'in' });
});

test('solo with samples, cancel cleans up, no access means nothing', async () => {
  const { rounds, jira, m } = setup();
  await rounds.start(A, '1');
  await rounds.submit(A, '1', draw('title'));
  await rounds.addSamples(A, '1');
  const r = await rounds.reveal(A, '1');
  assert.equal(r.entries.filter((e) => e.sample).length, 3);
  assert.ok(r.result.items.some((i) => i.kind !== 'agreed'));
  await assert.rejects(rounds.cancel(B, '1'), /started/);
  assert.equal((await rounds.overview()).length, 1);
  jira.denied = true;
  await assert.rejects(rounds.state(B, '1'));
  assert.deepEqual(await rounds.overview(), []);
  jira.denied = false;
  await rounds.cancel(A, '1');
  assert.equal(m.size, 0);
});

test('the brief says what to draw, what to leave out and what not to guess', () => {
  const text = buildBrief({
    issue: { key: 'SHOP-1', summary: 'Orders dashboard' },
    criteria: [{ type: 'search', text: 'Includes: Search' }, { type: 'chart', text: 'Does not include: Chart' }, { type: 'q-list', behaviour: true, text: '500 items? Load more.' }, { type: 'q-price', open: true, text: 'Which price counts?' }],
    result: { items: [{ type: 'search', says: 'yes', evidence: [{ quote: 'Search by customer name.' }] }, { type: 'chart', says: 'yes', evidence: [{ quote: 'Add a chart.' }] }] },
  });
  assert.match(text, /Include\n- Search: "Search by customer name\."\n\nLeave out, even if it seems useful\n- Chart\n/);
  assert.match(text, /Do not guess\. Ask us\n- Which price counts\?$/);
});

test('settling every difference makes all drawings the same', () => {
  const settledScore = (sketches) => agreement(sketches.map((s) => ({ sketch: { blocks: s.blocks.filter((b) => !b.gone) } })));
  const people = [entry('a', 'title', 'chart'), entry('b', 'title', 'chart', 'list'), entry('c', 'title', 'login')];
  const { items, score } = compare(people, { chart: { says: 'no', evidence: [] }, search: { says: 'yes', evidence: [] } });
  const after = (choices) => people.map((e) => settleSketch(e.sketch, items, choices));
  assert.equal(settledScore(after({})), score, 'nothing moves before a decision');
  const done = after(Object.fromEntries(items.filter((i) => i.options.length).map((i) => [i.type, ['chart', 'login'].includes(i.type) ? 'out' : 'in'])));
  assert.equal(settledScore(done), 100);
  assert.deepEqual(done.map((s) => s.blocks.filter((b) => !b.gone).map((b) => b.type).sort().join()), Array(3).fill('list,search,title'));
});

test('an idea in plain words becomes a ticket the spec can read', () => {
  const t = ticketFrom('A bookings page for our salon. People pick a date.\nNo login please.');
  assert.equal(t.summary, 'A bookings page for our salon');
  const spec = readSpec(src(t.lines.join('\n')));
  assert.deepEqual([spec.calendar.says, spec.login.says], ['yes', 'no']);
  assert.ok(ticketFrom('').summary.length > 0);
  assert.ok(ticketFrom('word '.repeat(300)).summary.length <= 90);
});

test('the demo site holds only what was agreed, and is safe to publish', () => {
  assert.equal(siteTitle('Add an orders dashboard for the client'), 'Orders dashboard');
  assert.equal(nounOf('An orders dashboard'), 'Order');
  const model = siteModel({ summary: 'Add <script>alert(1)</script> orders', blocks: [{ type: 'list' }, { type: 'search' }], behaves: { list: 'o0' } });
  const html = buildSite(model);
  assert.ok(!html.includes('<script>alert'));
  assert.ok(html.includes('type="search"') && html.includes('id="more"') && !html.includes('class="chart"'));
  for (const b of ALL) assert.ok(buildSite({ title: 'T', noun: 'Item', types: [b.type], behaves: {} }).includes('</html>'), b.type);
});

test('one plain line is enough to know what the website needs', () => {
  const kinds = { 'I want to build a website of salon': 'salon', 'a website for my bakery': 'food', 'online store for candles': 'shop', 'Add an orders dashboard for the client': 'dashboard', 'A website for my dog walking': 'business', 'site for our dental clinic': 'health', 'portfolio site': 'portfolio' };
  for (const [text, kind] of Object.entries(kinds)) assert.equal(kindOf(text), kind, text);
  for (const text of ['Fix login bug in the salon app', 'Add wishlist', 'Rotate the database keys', 'Restore backups to the page', '']) assert.equal(kindOf(text), null, text);
  const { spec } = inferSpec(src('A website for my salon'));
  assert.ok(['list', 'price', 'calendar', 'map'].every((x) => spec[x].says === 'yes' && spec[x].usual));
});

test('what people wrote beats what is usual, and the two are never mixed up', () => {
  const { spec } = inferSpec(src('A website for my salon.\nNo prices please.\nAdd a chat.'));
  assert.deepEqual([spec.price.says, !!spec.price.usual, spec.chat.says, !!spec.chat.usual], ['no', false, 'yes', false]);
  assert.match(spec.map.evidence[0].title, /^Usual for salon websites$/);
  const { items } = compare([entry('a', 'map')], spec);
  assert.equal(items.find((i) => i.type === 'map').usual, true);
  const brief = buildBrief({ issue: { summary: 'S', key: 'K-1' }, criteria: [{ type: 'map', text: 'Includes: Map' }], result: { items } });
  assert.ok(!brief.includes('find you'), 'a usual piece is never quoted as if the client said it');
});

test('every kind of website builds, with its own content and name', () => {
  const known = new Set(ALL.map((b) => b.type));
  for (const [key, k] of Object.entries(KINDS)) {
    assert.ok(k.needs.length <= 6 && k.needs.every(([type]) => known.has(type)), key);
    const html = buildSite(siteModel({ kind: key, summary: 'A website', blocks: ALL, behaves: {} }));
    assert.ok(html.endsWith('</html>') && !html.includes('undefined'), key);
    new Function(html.match(/<script>([\s\S]*)<\/script>/)[1]);
    if (k.items) assert.ok(html.includes(k.items[0][1]) && html.includes(k.brand), key);
  }
  assert.equal(siteModel({ kind: 'salon', summary: 'A website for Glow Salon', blocks: [], behaves: {} }).title, 'Glow Salon');
  assert.equal(siteModel({ kind: 'salon', summary: 'A website for my salon called Bloom', blocks: [], behaves: {} }).title, 'Bloom');
  assert.equal(ticketFrom('I want to build a website for my salon').summary, 'A website for my salon');
  assert.equal(ticketFrom('I want to see all orders').summary, 'I want to see all orders');
});

const offers = '🐕 | Morning walk | 45 minutes | $15.00 | Walks\n🐾 | Puppy visit | 30 minutes | 12 | Visits\n🏠 | Home stay | One night | 1,040 | Stays';
test('an AI plan for any business is used, and a messy one is cleaned', () => {
  const { plan, ignored } = cleanPlan({ kind: 'dog walking website', pieces: '1. Date | Walk day | Owners plan ahead.\n- alert | Updates | Owners worry.\n* Map | Where | Owners check.\nCarousel | x | y\nDate | again | twice', offers, headline: '**Happy dogs**' });
  assert.deepEqual([plan.name, plan.needs.map(([t]) => t), ignored, plan.line], ['Dog walking websites', ['calendar', 'notify', 'map'], ['Carousel'], 'Happy dogs']);
  assert.deepEqual(plan.items.map((i) => i[3]), [15, 12, 1040]);
  assert.equal(cleanPlan({ pieces: 'Map\nDate\nList', offers: offers.replace('$', '₹') }).plan.money, '₹');
  const { spec } = inferSpec(src('A website for my dog walking.\nNo map.'), plan);
  assert.deepEqual([spec.map.says, !!spec.map.usual, spec.calendar.usual], ['no', false, true], 'the client still beats the AI');
  assert.match(spec.calendar.evidence[0].title, /^AI suggestion/);
  const html = buildSite(siteModel({ plan, summary: 'x', blocks: ALL, behaves: {} }));
  assert.ok(html.includes('Morning walk') && html.includes('$1,040'));
});

test('a useless or hostile AI answer cannot get through', () => {
  for (const bad of [undefined, {}, { pieces: 'nonsense', offers }, { pieces: 'Map\nDate\nList', offers: '' }, { pieces: 5, offers: null }]) assert.ok(cleanPlan(bad).problem);
  const evil = '<img src=x onerror=alert(1)>"\';</script><script>alert(1)</script>';
  const { plan } = cleanPlan({ kind: evil, siteName: evil, headline: evil, about: evil, sectionName: evil, buttonText: evil, icon: evil, pieces: `Map | ${evil} | ${evil}\nDate\nList`, offers: Array(3).fill(`${evil} | ${evil} | ${evil} | 5 | ${evil}`).join('\n') });
  const html = buildSite(siteModel({ plan, summary: 'x', blocks: ALL, behaves: {} }));
  assert.equal(html.match(/<script/g).length, 1);
  assert.ok(!/<img/.test(html));
});
