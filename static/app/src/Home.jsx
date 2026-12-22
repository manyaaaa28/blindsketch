import { useEffect, useState } from 'react';
import { call, goTo, keyInUrl, openIssue, workOn } from './backend.js';
import Round from './Round.jsx';
import { Hero } from './Shared.jsx';
import { EXAMPLE } from '../../../src/core/idea.js';
import { inferSpec, KINDS } from '../../../src/core/kinds.js';
import { blockOf } from '../../../src/core/blocks.js';
import { Mute } from './Ghost.jsx';
import Planner from './Planner.jsx';

const STAGE = { drawing: ['Drawing', ''], revealed: ['Deciding', 'info'], done: ['Agreed', 'success'] };

export default function Home() {
  const [rows, setRows] = useState(null);
  const [projects, setProjects] = useState(null);
  const [project, setProject] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [own, setOwn] = useState('');
  const [open, setOpen] = useState(() => { const key = keyInUrl(); if (key) workOn(key); return key ? { key } : null; });
  const [idea, setIdea] = useState(EXAMPLE);
  // Once the ticket exists and the agent has it, our own guess would only compete with the plan.
  const [asked, setAsked] = useState(false);
  // The same reading the spec gets later, so what the ghost knows is never a mystery.
  const { spec, kind } = inferSpec([{ title: 'idea', text: idea }]);
  const heard = Object.entries(spec).filter(([, v]) => !v.usual);
  const usual = Object.keys(spec).filter((t) => spec[t].usual);
  const refresh = () => call('overview').then(setRows, (e) => { setRows([]); setError(e.message); });
  useEffect(() => {
    refresh();
    call('projects').then((p) => { setProjects(p); setProject(p[0]?.id || ''); }, (e) => setError(e.message));
  }, []);

  const show = (key, drawNow = false) => { workOn(key); goTo(key); setError(''); setOpen({ key, drawNow }); window.scrollTo(0, 0); };
  const back = () => { workOn(null); goTo(null); setAsked(false); setOpen(null); refresh(); };
  const ticket = async () => { const { key } = await call('createDemo', { projectId: project, idea }); setAsked(true); goTo(key); return key; };
  async function draw(planned) {
    setBusy(true); setError('');
    try {
      const key = planned || (await call('createDemo', { projectId: project, idea })).key;
      workOn(key);
      await call('start');
      show(key, true);
    } catch (e) { workOn(null); setError(e.message); refresh(); }
    setBusy(false);
  }

  if (open) {
    return (<>
      <nav className="crumbs"><button className="link" onClick={back}>← Home</button><Mute /><button className="link" onClick={() => openIssue(open.key)}>Open {open.key} in Jira</button></nav>
      <Round key={open.key} drawNow={open.drawNow} />
    </>);
  }
  return (
    <main className="home">
      <Hero>
        <label className="idea"><strong>What are you making?</strong>
          <textarea rows="3" maxLength="2000" readOnly={asked} value={idea} onFocus={(e) => { if (idea === EXAMPLE) e.target.select(); }} onChange={(e) => setIdea(e.target.value)} />
        </label>
        {!asked && <div className="ghost-reads" role="status">
          {heard.length > 0 && <p className="heard-now">You said: {heard.map(([t, { says }]) => <span key={t} className={says}>{says === 'no' ? 'no ' : ''}{blockOf(t).label}{says === 'unclear' ? '?' : ''}</span>)}</p>}
          {usual.length > 0 && <details><summary>The ghost has {usual.length} ideas for {KINDS[kind].unsure ? 'this' : KINDS[kind].name.toLowerCase()}. Peek?</summary><p className="heard-now">{usual.map((t) => <span key={t} className="usual">{KINDS[kind].needs.find(([x]) => x === t)[1]}</span>)}</p></details>}
          {!heard.length && !usual.length && <p className="heard-now">Say what it’s for, like “a website for my bakery”.</p>}
        </div>}
        <Planner ticket={ticket} onDraw={draw} busy={busy} disabled={!project || !idea.trim()}>
          <label>Creates a ticket in
            <select value={project} disabled={busy} onChange={(e) => setProject(e.target.value)}>
              {projects?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        </Planner>
      </Hero>
      {projects?.length === 0 && <p className="note">You need a Jira project first. Choose Projects at the side, create one (any template works), then come back here.</p>}
      {error && <p className="note bad" role="alert">{error}</p>}
      <section>
        <div className="settle">
          <h2>Your tickets</h2>
          <form className="own" onSubmit={(e) => { e.preventDefault(); if (own.trim()) show(own.trim().toUpperCase()); }}>
            <input type="text" aria-label="Ticket key" placeholder="Ticket key, like SHOP-12" value={own} onChange={(e) => setOwn(e.target.value)} /><button disabled={!own.trim()}>Open</button>
          </form>
        </div>
        {!rows && <p className="muted">Loading tickets…</p>}
        {rows?.length === 0 && <p className="muted">None yet. Click Draw now to try your first one.</p>}
        {rows?.length > 0 && (
          <ul className="rounds">
            {rows.map((r) => (
              <li key={r.key}>
                <button className="row" onClick={() => show(r.key)}>
                  <span className="key">{r.key}</span><span className="grow">{r.summary}</span>
                  <span className={`lozenge ${STAGE[r.status][1]}`}>{STAGE[r.status][0]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
