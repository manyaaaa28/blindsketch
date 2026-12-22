// In Jira this talks to Forge. `npm run preview` swaps in an in-memory copy running the same round logic.
const impl = import.meta.env.VITE_PREVIEW
  ? import('./preview.js')
  : import('@forge/bridge').then(({ invoke, rovo, router, view }) => ({
    rovoReady: () => rovo.isEnabled(),
    askAgent: (key) => rovo.open({ type: 'forge', agentKey: 'blind-sketch-guide', agentName: 'Blind Sketch Guide', prompt: `Plan the website for ${key}` }),
    context: async () => {
      await view.theme.enable().catch(() => {});
      const ctx = await view.getContext();
      // Only the home page has its own address. It lets an invite, or a refresh, land on the right ticket.
      const place = ctx.extension?.issue ? null : await view.createHistory().catch(() => null);
      const [, app, env] = String(ctx.localId).match(/extension\/([0-9a-f-]{36})\/([0-9a-f-]{36})/) || [];
      return { ...ctx, place, invite: (key) => (app ? `${ctx.siteUrl}/jira/apps/${app}/${env}/${key}` : `${ctx.siteUrl}/browse/${key}`) };
    },
    invoke,
    openUrl: (url) => router.open(url),
    openIssue: (key) => router.navigate(`/browse/${key}`),
  }));

// The home page can open any ticket in place. On a ticket's own panel this stays empty.
let issueKey = null;
export const workOn = (key) => { issueKey = key; };

export async function call(name, payload) {
  const res = await (await impl).invoke(name, issueKey ? { ...payload, issueKey } : payload);
  if (!res?.ok) throw new Error(res?.error || 'Blind Sketch did not get an answer. Try again.');
  return res.data;
}
let ctx = null;
export const getContext = async () => { ctx = await (await impl).context(); return ctx; };
export const inviteUrl = (key) => ctx.invite(key);
export const keyInUrl = () => ctx.place?.location?.pathname?.match(/([A-Z][A-Z0-9_]*-\d+)\/?$/)?.[1] || null;
export const goTo = (key) => { if (ctx.place && keyInUrl() !== (key || null)) ctx.place.push(key ? `/${key}` : '/'); };
export const rovoReady = async () => (await impl).rovoReady();
export const askAgent = async (key) => (await impl).askAgent(key);
export const openUrl = async (url) => (await impl).openUrl(url);
export const openIssue = async (key) => (await impl).openIssue(key);
