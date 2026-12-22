import { createRounds, UserError } from '../../../src/core/rounds.js';
import { ticketFrom } from '../../../src/core/idea.js';
import { buildSite, missingSite } from '../../../src/core/site.js';

const params = new URLSearchParams(location.search);
const users = { asha: { id: 'asha', name: 'Asha' }, ben: { id: 'ben', name: 'Ben' }, meera: { id: 'meera', name: 'Meera' } };
const user = users[params.get('user')] || users.asha;
const K = 'blind-sketch-preview:';
const store = {
  get: async (k) => JSON.parse(localStorage.getItem(K + k) || 'null') ?? undefined,
  set: async (k, v) => localStorage.setItem(K + k, JSON.stringify(v)),
  delete: async (k) => localStorage.removeItem(K + k),
  list: async (p) => Object.keys(localStorage).filter((k) => k.startsWith(K + p)).map((k) => JSON.parse(localStorage.getItem(k))),
};
const issue = { id: '10012', key: 'SHOP-12', summary: 'Add an orders dashboard for the client' };
const jira = {
  getIssue: async () => issue,
  getSources: async () => (await store.get('idea')) ? { confluence: 'ok', sources: [{ title: 'SHOP-12 (this ticket)', text: (await store.get('idea')).lines.join('\n') }] } : ({
    confluence: 'ok',
    sources: [
      { title: 'SHOP-12 (this ticket)', text: 'Add an orders dashboard for the client\nThe client wants to see today’s orders in one list.\nEach order shows its price.\nSend an alert when a new order arrives.' },
      { title: 'Client kickoff notes', url: 'https://example.com/wiki', text: 'No charts in the first version.\nStaff need to search orders by customer name.\nThe order list loads the newest 20 first.' },
    ],
  }),
  setAligned: async () => true,
  demoUrl: async () => `${location.origin}/`,
  addComment: async (_, c) => { window.lastComment = c; },
};
issue.summary = (await store.get('idea'))?.summary || issue.summary;
// Stands in for the public web address the real app gets from Forge.
if (params.get('t')) {
  const m = await store.get(`demo-site:${params.get('t')}`); window.fetch = async (_, o) => ({ ok: await createRounds({ store, jira }).reply(params.get('t'), JSON.parse(o.body)) });
  document.open(); document.write(m ? buildSite(m) : missingSite); document.close(); }
const r = createRounds({ store, jira });
const api = {
  state: () => r.state(user, issue.id), start: () => r.start(user, issue.id), plan: () => r.plan(user, issue.id), submit: (p) => r.submit(user, issue.id, p.sketch, p.answers), submitGuest: (p) => r.submitGuest(user, issue.id, p),
  addSamples: () => r.addSamples(user, issue.id), reveal: () => r.reveal(user, issue.id), decide: (p) => r.decide(user, issue.id, p.type, p.choice),
  followSpec: () => r.followSpec(user, issue.id), parkQuestions: () => r.parkQuestions(user, issue.id), finish: () => r.finish(user, issue.id), saveBuild: (p) => r.saveBuild(user, issue.id, p), cancel: () => r.cancel(user, issue.id), shareDemo: () => r.shareDemo(user, issue.id), unshareDemo: () => r.unshareDemo(user, issue.id),
  overview: () => r.overview(), projects: async () => [{ id: '1', key: 'SHOP', name: 'Shop' }], createDemo: async ({ idea }) => { const t = ticketFrom(idea); await store.set('idea', t); issue.summary = t.summary; await store.delete(`round:${issue.id}`); await store.delete(`plan:${issue.id}`); return { key: issue.key }; },
};
export async function invoke(name, payload = {}) {
  await new Promise((f) => setTimeout(f, 120));
  try { return { ok: true, data: await api[name](payload) }; } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    throw e;
  }
}
export const context = async () => ({ invite: () => `${location.origin}/?user=ben`, ...(params.get('page') === 'home' ? { extension: { type: 'jira:globalPage' } } : { extension: { issue } }) });
export const openIssue = () => { location.search = ''; };
export const openUrl = (url) => { window.open(url, '_blank'); };
// There is no Rovo here. This canned answer only stands in for the real agent, in the format it sends.
export const rovoReady = async () => true;
export const askAgent = async () => { setTimeout(() => r.savePlan(user, issue.id, {
  kind: 'Dog walking', siteName: 'Your Dog Walker', headline: 'Happy dogs. Calm evenings.', about: 'Small groups, long walks, and a photo after every one.', sectionName: 'Our walks', buttonText: 'Book a walk', icon: '🐕',
  pieces: 'List | Walks | Owners compare walk lengths.\nDate | Walk day | Owners plan walks around work.\nPrice | Prices | Owners book every week, so cost matters.\nAlert | Walk updates | Owners worry until the dog is home.\nPhoto | Photos | Owners want to see who holds the lead.\nChat | Messages | Plans change at the last minute.\nCarousel | Slides | Not a real piece.',
  offers: '🐕 | Morning walk | 45 minutes | 15 | Walks\n🌳 | Long park walk | 90 minutes | 25 | Walks\n🐾 | Puppy visit | 30 minutes | 12 | Visits\n🏠 | Home stay | One night | 40 | Stays\n🛁 | Bath and brush | 1 hour | 30 | Visits',
}), 2500); };
