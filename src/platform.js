import api, { route, webTrigger } from '@forge/api';
import { kvs, WhereConditions } from '@forge/kvs';
import { adfToText, htmlToText, mainWords, sameTopic } from './core/spec.js';
import { UserError } from './core/rounds.js';
import { ticketFrom } from './core/idea.js';

export const store = {
  get: (k) => kvs.get(k),
  set: (k, v) => kvs.set(k, v),
  delete: (k) => kvs.delete(k),
  async list(prefix) {
    const out = [];
    let cursor;
    do {
      let q = kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(100);
      if (cursor) q = q.cursor(cursor);
      const page = await q.getMany();
      out.push(...page.results.map((r) => r.value));
      cursor = page.nextCursor;
    } while (cursor);
    return out;
  },
};

const json = { Accept: 'application/json', 'Content-Type': 'application/json' };

async function jiraCall(path, options = {}, denied = 'Jira did not allow that.', bad = null) {
  const res = await api.asUser().requestJira(path, { headers: json, ...options });
  if (res.ok) return res.status === 204 ? null : res.json();
  console.error('Jira request failed', res.status);
  if (res.status === 400 && bad) throw new UserError(bad);
  throw new UserError(res.status === 404 ? 'That ticket was not found, or you cannot open it.' : res.status === 403 || res.status === 401 ? denied : `Jira could not finish that request (${res.status}).`);
}

export async function currentUser() {
  const me = await jiraCall(route`/rest/api/3/myself`);
  return { id: me.accountId, name: me.displayName };
}

async function confluencePages(issue) {
  // Pages that name the ticket come first, then pages whose title is clearly about the same thing.
  const queries = [{ cql: `type = page AND text ~ "${issue.key}"`, limit: 3, fits: () => true }];
  const words = mainWords(issue.summary).slice(0, 5);
  if (words.length > 1) queries.push({ cql: `type = page AND (${words.map((w) => `title ~ "${w}"`).join(' OR ')})`, limit: 25, fits: (title) => sameTopic(issue.summary, title) });
  const pages = new Map();
  for (const { cql, limit, fits } of queries) {
    const res = await api.asUser().requestConfluence(route`/wiki/rest/api/search?cql=${cql}&limit=${limit}`, { headers: json });
    if (!res.ok) throw new Error(`Confluence search ${res.status}`);
    const data = await res.json();
    for (const r of data.results || []) {
      if (r.content?.id && pages.size < 3 && fits(r.content.title)) pages.set(r.content.id, { title: r.content.title, url: (data._links?.base || '') + (r.url || '') });
    }
  }
  const read = await Promise.all([...pages].map(async ([id, p]) => {
    const res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages/${id}?body-format=storage`, { headers: json });
    if (!res.ok) throw new Error(`Confluence page ${res.status}`);
    const html = (await res.json()).body?.storage?.value || '';
    // Confluence search is fuzzy, so check that the page really names this ticket.
    const named = new RegExp(`\\b${issue.key}\\b`, 'i').test(html);
    return named || sameTopic(issue.summary, p.title) ? { ...p, text: htmlToText(html) } : null;
  }));
  return read.filter(Boolean);
}

export const jira = {
  async getIssue(ref) {
    const d = await jiraCall(route`/rest/api/3/issue/${String(ref)}?fields=summary,description`);
    return { id: d.id, key: d.key, summary: d.fields.summary || '', description: adfToText(d.fields.description) };
  },
  async getSources(issue) {
    const sources = [{ title: `${issue.key} (this ticket)`, text: `${issue.summary}\n${issue.description}` }];
    try {
      return { sources: [...sources, ...await confluencePages(issue)], confluence: 'ok' };
    } catch (e) {
      // Confluence is optional. The round still works from the ticket alone, and the screen says so.
      if (e?.name === 'NeedsAuthenticationError') throw e;
      console.warn('Confluence evidence skipped:', e?.message);
      return { sources, confluence: 'unavailable' };
    }
  },
  async addComment(issue, { criteria, score, entries, items }) {
    const text = (t, marks) => ({ type: 'text', text: t, ...(marks ? { marks } : {}) });
    const para = (...content) => ({ type: 'paragraph', content });
    const quotes = items.filter((i) => !i.usual).flatMap((i) => i.evidence.map((e) => ({ label: i.label, ...e }))).slice(0, 6);
    const people = entries.map((e) => e.name).join(', ');
    const content = [
      { type: 'heading', attrs: { level: 3 }, content: [text('Agreed requirements (Blind Sketch)')] },
      para(text(`${entries.length} wireframes compared (${people}). Team alignment was ${score}% before discussion.`)),
    ];
    const section = (title, rows) => {
      if (!rows.length) return;
      content.push(para(text(title, [{ type: 'strong' }])));
      content.push({ type: 'bulletList', content: rows.map((c) => ({ type: 'listItem', content: [para(text(c.text))] })) });
    };
    section('Agreed scope', criteria.filter((c) => !c.behaviour && !c.open));
    section('How it behaves', criteria.filter((c) => c.behaviour));
    section('Still to ask', criteria.filter((c) => c.open));
    if (quotes.length) {
      content.push(para(text('Evidence', [{ type: 'strong' }])));
      content.push({ type: 'bulletList', content: quotes.map((q) => ({
        type: 'listItem',
        content: [para(text(`${q.label}: “${q.quote}” from `), text(q.title, /^https:\/\//.test(q.url || '') ? [{ type: 'link', attrs: { href: q.url } }] : undefined))],
      })) });
    }
    await jiraCall(route`/rest/api/3/issue/${issue.id}/comment`, { method: 'POST', body: JSON.stringify({ body: { type: 'doc', version: 1, content } }) }, 'You need permission to comment on this ticket.');
  },
  // The label is a bonus: people who can comment but not edit still get their agreement saved.
  async setAligned(issue, on) {
    try {
      await jiraCall(route`/rest/api/3/issue/${issue.id}`, { method: 'PUT', body: JSON.stringify({ update: { labels: [{ [on ? 'add' : 'remove']: 'aligned' }] } }) });
      return true;
    } catch (e) {
      if (e?.name === 'NeedsAuthenticationError') throw e;
      return false;
    }
  },
  async projects() {
    const d = await jiraCall(route`/rest/api/3/project/search?maxResults=50&action=create`);
    // Software projects first: a service desk is a poor home for a practice ticket.
    const rank = (p) => ['software', 'business'].indexOf(p.projectTypeKey) + 1 || 3;
    return d.values.sort((a, b) => rank(a) - rank(b)).map((p) => ({ id: p.id, key: p.key, name: p.name }));
  },
  demoUrl: () => webTrigger.getUrl('demo-site'),
  async createDemo(projectId, idea) {
    const { summary, lines } = ticketFrom(idea);
    const d = await jiraCall(route`/rest/api/3/issue/createmeta/${String(projectId)}/issuetypes`);
    const types = (d.issueTypes || d.values || []).filter((t) => !t.subtask);
    const type = types.find((t) => /^(task|story)$/i.test(t.name)) || types[0];
    if (!type) throw new UserError('This project has no ticket type you can create.');
    const made = await jiraCall(route`/rest/api/3/issue`, {
      method: 'POST',
      body: JSON.stringify({ fields: {
        project: { id: String(projectId) }, issuetype: { id: type.id }, summary,
        description: { type: 'doc', version: 1, content: lines.map((t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] })) },
      } }),
    }, 'You need permission to create tickets in this project.', 'This project asks for extra details on every new ticket. Choose another project.');
    return { key: made.key };
  },
};
