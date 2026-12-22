import { cleanSketch } from './blocks.js';
import { inferSpec, KINDS } from './kinds.js';
import { cleanPlan } from './plan.js';
import { buildAgreed, compare, criteria } from './match.js';
import { sampleEntries } from './samples.js';
import { ghostOf } from './ghost.js';
import { siteModel } from './site.js';
import { answerCriteria, cleanAnswers, compareAnswers, LATER, openQuestions, readHints } from './questions.js';

export class UserError extends Error {}
const need = (ok, msg) => { if (!ok) throw new UserError(msg); };

// store: get/set/delete/list(prefix). jira: getIssue/getSources/addComment, all acting as the signed-in user.
export function createRounds({ store, jira, now = Date.now }) {
  const roundKey = (issue) => `round:${issue.id}`;
  const entryPrefix = (r) => `sketch:${r.issueId}:${r.id}:`;
  const choicePrefix = (r) => `choice:${r.issueId}:${r.id}:`;
  const shotKey = (r) => `shot:${r.issueId}:${r.id}`;

  // Loading the issue as the user is also the permission check: no access, no round.
  async function load(ref) {
    const issue = await jira.getIssue(ref);
    const round = (await store.get(roundKey(issue))) || null;
    return { issue, round };
  }
  const entriesOf = async (r) => (await store.list(entryPrefix(r))).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  const choicesOf = async (r) => Object.fromEntries((await store.list(choicePrefix(r))).map((c) => [c.type, c.choice]));
  const save = async (issue, r, score = null) => {
    await store.set(roundKey(issue), r);
    await store.set(`index:${issue.id}`, { issueId: issue.id, status: r.status, score, updatedAt: now() });
  };
  const planKey = (issue) => `plan:${issue.id}`;
  // One demo link per ticket. It stays the same when the team agrees again, and always shows the latest agreement.
  const linkKey = (issue) => `demo-link:${issue.id}`;
  const replyPrefix = (id) => `reply:${id}:`;
  const siteKey = (token) => `demo-site:${token}`;
  async function writeSite(issue, round, token) {
    const choices = await choicesOf(round);
    const answers = compareAnswers(await entriesOf(round), round.hints);
    const behaves = Object.fromEntries(answers.map((q) => [q.type, q.kind === 'agreed' ? Object.values(q.answers)[0] : choices[q.key]]).filter(([, a]) => /^o\d$/.test(a)));
    await store.set(siteKey(token), { issueId: issue.id, ...siteModel({ kind: round.kind, plan: round.plan, summary: issue.summary, blocks: round.agreed.blocks, behaves }) });
  }
  const isIn = (r, entries, user) => r.startedBy === user.id || entries.some((e) => e.id === user.id);

  async function view(issue, round, user) {
    const base = { issue: { key: issue.key, summary: issue.summary }, me: user.id };
    if (!round) return { ...base, round: null };
    const entries = await entriesOf(round);
    const mine = entries.find((e) => e.id === user.id) || null;
    const out = {
      ...base,
      round: { id: round.id, status: round.status, startedBy: round.startedBy, startedByName: round.startedByName, revealedAt: round.revealedAt || null },
      people: entries.map(({ id, name, sample, guest }) => ({ id, name, sample: !!sample, guest: !!guest })),
      mine: mine?.sketch || null,
      canAct: isIn(round, entries, user),
    };
    // Other people's drawings leave the server only after the reveal.
    if (round.status === 'drawing') return out;
    out.entries = entries;
    out.result = compare(entries, round.spec);
    out.questions = compareAnswers(entries, round.hints);
    out.ghost = ghostOf(entries, round.spec);
    const k = round.plan || KINDS[round.kind];
    out.site = k ? { name: k.name, ai: !!k.ai } : null;
    out.confluence = round.confluence;
    out.choices = await choicesOf(round);
    out.sources = round.sources;
    if (round.status === 'done') {
      out.agreed = round.agreed;
      out.labelled = !!round.labelled;
      out.criteria = round.criteria;
      out.demo = (await store.get(linkKey(issue)))?.url || null;
      out.replies = (await store.list(replyPrefix(issue.id))).filter((r) => r.at >= round.doneAt).sort((a, b) => b.at - a.at);
      out.build = (await store.get(shotKey(round))) || null;
    }
    return out;
  }

  const api = {
    async state(user, ref) {
      const { issue, round } = await load(ref);
      return view(issue, round, user);
    },
    async plan(user, ref) {
      const { issue } = await load(ref);
      const plan = await store.get(planKey(issue));
      return plan ? { name: plan.name, needs: plan.needs } : null;
    },
    // The agent's plan is a suggestion. It cannot touch a round, a decision or the ticket.
    async savePlan(user, ref, raw) {
      const { issue, round } = await load(ref);
      const { plan, problem, ignored } = cleanPlan(raw);
      need(plan, problem);
      await store.set(planKey(issue), plan);
      return { issue: issue.key, kind: plan.name, pieces: plan.needs.map(([, name]) => name), ignored, open: !!round && round.status !== 'done' };
    },
    async start(user, ref) {
      const { issue, round } = await load(ref);
      if (round && round.status !== 'done') return view(issue, round, user);
      const { sources, confluence } = await jira.getSources(issue);
      const plan = (await store.get(planKey(issue))) || null;
      const next = {
        id: now().toString(36), issueId: issue.id, status: 'drawing',
        startedBy: user.id, startedByName: user.name, startedAt: now(),
        ...inferSpec(sources, plan), plan, hints: readHints(sources), sources: sources.map(({ title, url }) => ({ title, url: url || null })), confluence,
      };
      await save(issue, next);
      if (round?.labelled) await jira.setAligned(issue, false);
      return view(issue, next, user);
    },
    async submit(user, ref, raw, answers) {
      const { issue, round } = await load(ref);
      need(round?.status === 'drawing', 'This round is no longer taking drawings.');
      const sketch = cleanSketch(raw);
      need(sketch.blocks.length > 0, 'Add at least one component so your wireframe can be compared.');
      await store.set(entryPrefix(round) + user.id, { id: user.id, name: user.name, sketch, answers: cleanAnswers(sketch, answers), at: now() });
      return view(issue, round, user);
    },
    // Clients rarely have a Jira account, so a teammate can hand over their screen for one turn.
    async submitGuest(user, ref, { name, sketch: raw, answers }) {
      const { issue, round } = await load(ref);
      need(round?.status === 'drawing', 'This round is no longer taking wireframes.');
      const entries = await entriesOf(round);
      need(isIn(round, entries, user), 'Only people in this round can add a client.');
      need(entries.filter((e) => e.guest).length < 5, 'A round can have up to five clients.');
      const who = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      need(who, 'Enter the client’s name first.');
      const sketch = cleanSketch(raw);
      need(sketch.blocks.length > 0, 'Add at least one component so the wireframe can be compared.');
      const at = now();
      const id = `guest-${at.toString(36)}`;
      await store.set(entryPrefix(round) + id, { id, name: `${who} (client)`, guest: true, addedBy: user.id, sketch, answers: cleanAnswers(sketch, answers), at });
      return view(issue, round, user);
    },
    async addSamples(user, ref) {
      const { issue, round } = await load(ref);
      need(round?.status === 'drawing', 'Sample teammates can only join while people are drawing.');
      need(isIn(round, await entriesOf(round), user), 'Only people in this round can add sample teammates.');
      for (const e of sampleEntries(round.spec)) await store.set(entryPrefix(round) + e.id, { ...e, at: now() });
      return view(issue, round, user);
    },
    async reveal(user, ref) {
      const { issue, round } = await load(ref);
      need(round, 'Start a round first.');
      if (round.status !== 'drawing') return view(issue, round, user);
      const entries = await entriesOf(round);
      need(isIn(round, entries, user), 'Only people in this round can reveal the drawings.');
      need(entries.length >= 2, 'You need at least two wireframes to compare.');
      const next = { ...round, status: 'revealed', revealedAt: now() };
      await save(issue, next, compare(entries, round.spec).score);
      return view(issue, next, user);
    },
    async decide(user, ref, type, choice) {
      const { issue, round } = await load(ref);
      need(round?.status === 'revealed', 'This round is not open for decisions.');
      const entries = await entriesOf(round);
      need(isIn(round, entries, user), 'Only people in this round can decide.');
      const item = compare(entries, round.spec).items.find((i) => i.type === type);
      const q = compareAnswers(entries, round.hints).find((x) => x.key === type && x.kind !== 'agreed');
      need(item?.options.includes(choice) || (q && (choice === LATER || q.options.some((o) => o.id === choice))), 'That choice is not available.');
      await store.set(choicePrefix(round) + type, { type, choice, by: user.id });
      return view(issue, round, user);
    },
    // Settles whatever is still open and has a clear answer in the ticket or its pages.
    async followSpec(user, ref) {
      const { issue, round } = await load(ref);
      need(round?.status === 'revealed', 'This round is not open for decisions.');
      const entries = await entriesOf(round);
      need(isIn(round, entries, user), 'Only people in this round can decide.');
      const choices = await choicesOf(round);
      for (const i of compare(entries, round.spec).items) {
        const choice = { yes: 'in', no: 'out' }[i.says];
        if (!choices[i.type] && i.options.includes(choice)) await store.set(choicePrefix(round) + i.type, { type: i.type, choice, by: user.id });
      }
      return view(issue, round, user);
    },
    // Keeps every unanswered hidden question as something to ask, rather than guessing.
    async parkQuestions(user, ref) {
      const { issue, round } = await load(ref);
      need(round?.status === 'revealed', 'This round is not open for decisions.');
      const entries = await entriesOf(round);
      need(isIn(round, entries, user), 'Only people in this round can decide.');
      for (const q of openQuestions(compareAnswers(entries, round.hints), await choicesOf(round))) await store.set(choicePrefix(round) + q.key, { type: q.key, choice: LATER, by: user.id });
      return view(issue, round, user);
    },
    async finish(user, ref) {
      const { issue, round } = await load(ref);
      if (round?.status === 'done') return view(issue, round, user);
      need(round?.status === 'revealed', 'Reveal the drawings first.');
      const entries = await entriesOf(round);
      need(isIn(round, entries, user), 'Only people in this round can save the agreement.');
      const result = compare(entries, round.spec);
      const choices = await choicesOf(round);
      const open = result.items.filter((i) => i.options.length && !choices[i.type]);
      need(!open.length, `Still to settle: ${open.map((i) => i.label).join(', ')}.`);
      const questions = compareAnswers(entries, round.hints);
      const unanswered = openQuestions(questions, choices).length;
      need(!unanswered, `Still to settle: ${unanswered} hidden ${unanswered === 1 ? 'question' : 'questions'}.`);
      const list = [...criteria(result.items, choices), ...answerCriteria(questions, choices)];
      await jira.addComment(issue, { criteria: list, score: result.score, entries, items: result.items });
      const labelled = await jira.setAligned(issue, true);
      const next = { ...round, labelled, status: 'done', doneAt: now(), criteria: list, agreed: buildAgreed(entries, result.items, choices) };
      await save(issue, next, result.score);
      const link = await store.get(linkKey(issue));
      if (link) await writeSite(issue, next, link.token);
      return view(issue, next, user);
    },
    // Makes a public page. Only someone from the round can do it, and only by asking.
    async shareDemo(user, ref) {
      const { issue, round } = await load(ref);
      need(round?.status === 'done', 'Save the agreement first.');
      need(isIn(round, await entriesOf(round), user), 'Only people in this round can share a demo.');
      if (await store.get(linkKey(issue))) return view(issue, round, user);
      const token = crypto.randomUUID();
      const url = `${await jira.demoUrl()}?t=${token}`;
      await writeSite(issue, round, token);
      await store.set(linkKey(issue), { token, url, by: user.id });
      return view(issue, round, user);
    },
    // Comes from the public page, so there is no user. The link is the only key, and all it can do is leave a short note.
    async reply(token, raw) {
      const site = /^[0-9a-f-]{36}$/.test(token || '') ? await store.get(siteKey(token)) : null;
      if (!site?.issueId || typeof raw?.ok !== 'boolean') return false;
      const note = String(raw.note || '').replace(/[\p{Cc}\s]+/gu, ' ').trim().slice(0, 300);
      if (!raw.ok && !note) return false;
      if ((await store.list(replyPrefix(site.issueId))).length >= 30) return false;
      const id = crypto.randomUUID();
      await store.set(replyPrefix(site.issueId) + id, { id, ok: raw.ok, note, at: now() });
      return true;
    },
    async unshareDemo(user, ref) {
      const { issue, round } = await load(ref);
      need(round && isIn(round, await entriesOf(round), user), 'Only people in this round can turn off the link.');
      const link = await store.get(linkKey(issue));
      if (link) { await store.delete(siteKey(link.token)); await store.delete(linkKey(issue)); }
      return view(issue, round, user);
    },
    async saveBuild(user, ref, { image, marks }) {
      const { issue, round } = await load(ref);
      need(round?.status === 'done', 'Save the agreement first.');
      need(isIn(round, await entriesOf(round), user), 'Only people in this round can check the build.');
      need(typeof image === 'string' && image.length <= 220000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image), 'That picture could not be used. Try a smaller screenshot.');
      const types = new Set(round.criteria.filter((c) => !c.open).map((c) => c.type));
      const clean = Object.fromEntries(Object.entries(marks || {}).filter(([t, v]) => types.has(t) && typeof v === 'boolean'));
      await store.set(shotKey(round), { image, marks: clean });
      return view(issue, round, user);
    },
    async cancel(user, ref) {
      const { issue, round } = await load(ref);
      need(round && round.status !== 'done', 'There is no open round to cancel.');
      need(round.startedBy === user.id, 'Only the person who started this round can cancel it.');
      for (const e of await entriesOf(round)) await store.delete(entryPrefix(round) + e.id);
      for (const t of Object.keys(await choicesOf(round))) await store.delete(choicePrefix(round) + t);
      const link = await store.get(linkKey(issue));
      // Without a round there would be no button left to turn the link off.
      if (link) { await store.delete(siteKey(link.token)); await store.delete(linkKey(issue)); }
      for (const r of await store.list(replyPrefix(issue.id))) await store.delete(replyPrefix(issue.id) + r.id);
      await store.delete(roundKey(issue));
      await store.delete(`index:${issue.id}`);
      return view(issue, null, user);
    },
    // Only lists tickets this user can open, using titles Jira returned to them.
    async overview() {
      const rows = (await store.list('index:')).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 25);
      const seen = await Promise.all(rows.map(async (r) => {
        try {
          const issue = await jira.getIssue(r.issueId);
          return { key: issue.key, summary: issue.summary, status: r.status, score: r.score, updatedAt: r.updatedAt };
        } catch { return null; }
      }));
      return seen.filter(Boolean);
    },
  };
  return api;
}
