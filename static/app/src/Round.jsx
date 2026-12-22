import { useCallback, useEffect, useRef, useState } from 'react';
import { call, inviteUrl } from './backend.js';
import Board from './Board.jsx';
import Sketch, { depth } from './Sketch.jsx';
import BuildCheck from './BuildCheck.jsx';
import Questions, { Dots } from './Questions.jsx';
import Brief, { copyText } from './Brief.jsx';
import Demo from './Demo.jsx';
import Planner from './Planner.jsx';
import { Avatar, Back, Hero, bare, roleOf, tint } from './Shared.jsx';
import { LATER, liveQuestions, openQuestions, questionsFor, UNSURE } from '../../../src/core/questions.js';
import { blockOf } from '../../../src/core/blocks.js';
import { settleSketch } from '../../../src/core/match.js';
import Ghost, { Confetti, useCount } from './Ghost.jsx';
import { play } from './sound.js';

const CHOICES = { in: 'Include', out: 'Leave out', top: 'Top', middle: 'Middle', bottom: 'Bottom' };

export default function Round({ inPanel, drawNow }) {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [drawing, setDrawing] = useState(!!drawNow);
  const [pending, setPending] = useState(null);
  const [client, setClient] = useState('');
  const [seat, setSeat] = useState(null);
  const [thanks, setThanks] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [count, setCount] = useState(0);
  const [fresh, setFresh] = useState(false);
  const [bet, setBet] = useState(null);
  const last = useRef(null);
  const seq = useRef(0);

  // A slow poll must never overwrite the result of something the user just did.
  const accept = useCallback((next, n) => {
    if (n !== seq.current) return;
    const was = last.current;
    last.current = next;
    if (was?.round?.status === 'drawing' && next.round?.status === 'revealed') { setCount(3); setFresh(true); }
    if (next.round?.status !== 'drawing') { setDrawing(false); setPending(null); setSeat(null); }
    setS(next);
  }, []);
  const act = useCallback(async (name, payload) => {
    const n = ++seq.current;
    setBusy(name); setError('');
    try { accept(await call(name, payload), n); return true; } catch (e) { setError(e.message); return false; } finally { setBusy(''); }
  }, [accept]);

  useEffect(() => { act('state'); }, [act]);
  const status = s?.round?.status;
  useEffect(() => {
    // A finished round only changes when a client answers the demo link.
    if (!s || (status === 'done' && !s.demo)) return undefined;
    const t = setInterval(() => {
      if (document.hidden) return;
      const n = seq.current;
      call('state').then((next) => accept(next, n), () => {});
    }, status === 'done' ? 15000 : 3000);
    return () => clearInterval(t);
  }, [!s, status, !!s?.demo, accept]);
  useEffect(() => {
    if (!count) return undefined;
    play('tick');
    const t = setTimeout(() => setCount(count - 1), 700);
    return () => clearTimeout(t);
  }, [count]);

  // Jira keeps its own scroll position when a step gets shorter, so bring each new step into view.
  const step = s && [status, drawing, !!pending, seat, count > 0].join();
  const shown = useRef(null);
  useEffect(() => {
    if (step && shown.current && shown.current !== step) {
      const main = document.querySelector('main');
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
      // Jira's sticky title covers the top of the panel and ignores our scroll offset, so leave room behind it.
      if (inPanel) document.body.classList.add('under-title');
      main.scrollIntoView({ block: 'start' });
    }
    if (step) shown.current = step;
  }, [step, inPanel]);

  const problem = error && <p className="note bad" role="alert">{error}</p>;
  if (!s) return problem ? <main>{problem}<button onClick={() => act('state')}>Try again</button></main> : <p className="note">Loading this ticket’s check…</p>;

  const begin = (who) => { setSeat(who); setPending(null); setThanks(''); setAttempt(attempt + 1); setDrawing(true); };

  if (!s.round) {
    return (
      <main>{problem}
        <Hero><Planner known={s.issue.key} ticket={async () => s.issue.key} busy={busy === 'start'} onDraw={async () => { if (await act('start')) begin(null); }} /></Hero>
      </main>
    );
  }

  async function hand(sketch, answers) {
    const ok = seat ? await act('submitGuest', { name: seat, sketch, answers }) : await act('submit', { sketch, answers });
    if (!ok) return;
    setThanks(seat ? `Thanks, ${seat}. Hand the screen back.` : '');
    setDrawing(false); setPending(null); setSeat(null); setClient('');
  }

  if (status === 'drawing') {
    if (drawing) {
      return (
        <main>
          {!pending && <h1 className="ticket">{s.issue.summary}</h1>}
          {problem}
          {seat && <p><span className="lozenge discovery">{seat}’s turn</span></p>}
          {pending ? <Questions questions={questionsFor(pending)} busy={!!busy} onDone={(answers) => hand(pending, answers)} />
            : <Board key={attempt} initial={null} busy={!!busy} onSubmit={(sketch) => {
              if (!sketch) setAttempt(attempt + 1);
              else if (questionsFor(sketch).length) { setPending(sketch); } else hand(sketch, {});
            }} />}
        </main>
      );
    }
    const alone = s.canAct && s.mine && s.people.length < 2;
    return (
      <main className="lobby">
        <h1>{thanks || (!s.mine ? 'What does this ticket look like to you?' : alone ? 'You’re in. Who else?' : `${s.people.length} cards down.`)}</h1>
        {problem}
        <div className="gallery" style={{ '--n': Math.min(6, Math.max(3, s.people.length) + 1) }}>
          {s.people.map((p, i) => (
            <figure key={p.id} className="screen deal" style={tint(i)}>
              <figcaption><Avatar name={p.name} i={i} /><span className="grow">{p.id === s.me ? 'You' : bare(p.name)}</span>{roleOf(p) && <span className="lozenge">{roleOf(p)}</span>}</figcaption>
              {p.id === s.me && s.mine ? <Sketch height={400} sketch={s.mine} label="Your drawing. Only you can see it." /> : <Back height={400} />}
            </figure>
          ))}
          {s.people.length < 3 && <div className="empty">Waiting for the next card</div>}
          <figure className="screen spec"><figcaption><span className="avatar" aria-hidden="true">§</span>The spec</figcaption><Back height={400}><Ghost size={72} /></Back></figure>
        </div>
        <div className="actions">
          {!s.mine && <button className="primary big" onClick={() => begin(null)}>Draw mine</button>}
          {alone && <button className="primary big" disabled={!!busy} onClick={() => act('addSamples')}>{busy === 'addSamples' ? 'Dealing…' : 'Play with sample teammates'}</button>}
        </div>
        {s.canAct && s.mine && s.people.length > 1 && <div className="bet">
          <h2>Place your bet. How alike are they?</h2>
          <div className="picks">{BETS.map(([text], i) => <button key={text} disabled={!!busy} onClick={() => { play('flip'); setBet(i); act('reveal'); }}>{text}</button>)}</div>
        </div>}
        {s.mine && <Invite url={inviteUrl(s.issue.key)} />}
        <div className="quiet">
          {s.mine && <button className="link" onClick={() => begin(null)}>Redraw mine</button>}
          {s.round.startedBy === s.me && <button className="link" disabled={!!busy} onClick={() => act('cancel')}>Cancel</button>}
        </div>
        {s.canAct && s.mine && <details><summary>Is your client next to you?</summary>
          <form className="own" onSubmit={(e) => { e.preventDefault(); if (client.trim()) begin(client.trim()); }}>
            <input id="client" type="text" maxLength="40" aria-label="Client’s name" placeholder="Their name" value={client} onChange={(e) => setClient(e.target.value)} /><button disabled={!client.trim() || !!busy}>Pass them the screen</button>
          </form>
        </details>}
      </main>
    );
  }

  if (count) return <main className="count" role="status"><span key={count}>{count}</span></main>;
  return status === 'done'
    ? <Done s={s} act={act} busy={busy} problem={problem} again={async () => { setBet(null); if (await act('start')) begin(null); }} />
    : <Reveal s={s} act={act} busy={busy} problem={problem} fresh={fresh} bet={bet} />;
}

// A link that opens this exact round, for anyone who can already open the ticket.
function Invite({ url }) {
  const [said, setSaid] = useState('');
  const box = useRef(null);
  return (
    <div className="invite">
      <input ref={box} type="text" readOnly value={url} aria-label="Invite link" onFocus={(e) => e.target.select()} />
      <button onClick={async () => setSaid(await copyText(box.current) ? 'Copied. Their card appears here by itself.' : 'Press Ctrl+C to copy.')}>Copy invite link</button>
      <span className="muted" role="status">{said || 'For teammates who can open this ticket.'}</span>
    </div>
  );
}

const BETS = [['Nearly the same', 70], ['About half', 35], ['Not even close', 0]];
const SAYS = { yes: 'The spec mentions', no: 'The spec says no to', unclear: 'The spec contradicts itself about' };

function Evidence({ items }) {
  return items.map((e, n) => (
    <blockquote key={n}>{e.usual ? e.quote : `“${e.quote}”`} <cite>{/^https:/.test(e.url || '') ? <a href={e.url} target="_blank" rel="noreferrer">{e.title}</a> : e.title}</cite></blockquote>
  ));
}

function Gallery({ s, focus, onFlip, sketches }) {
  const [picked, setPicked] = useState(null);
  const { ghost } = s;
  const label = (t) => blockOf(t).label;
  const drawn = sketches || s.entries.map((e) => e.sketch);
  const height = depth([...drawn, ghost.sketch]);
  const spec = { ...ghost.sketch, blocks: ghost.sketch.blocks.map((b) => (sketches && s.choices[b.type] === 'out' ? { ...b, gone: true } : b)) };
  return (<>
    <div className="gallery" style={{ '--n': Math.min(6, s.entries.length + 1) }}>
      {s.entries.map((e, i) => (
        <figure key={e.id} className="screen flip" style={{ ...tint(i), animationDelay: `${i * 140}ms` }}>
          <figcaption><Avatar name={e.name} i={i} /><span className="grow">{e.id === s.me ? 'You' : bare(e.name)}</span>{roleOf(e) && <span className="lozenge">{roleOf(e)}</span>}</figcaption>
          <Sketch height={height} sketch={drawn[i]} focusType={focus} label={`Drawing by ${e.name}`} />
        </figure>
      ))}
      <figure className={onFlip ? 'screen spec waiting' : 'screen spec'}>
        <figcaption><span className="avatar" aria-hidden="true">§</span><span className="grow">The spec</span></figcaption>
        {onFlip ? <Back height={height} onFlip={onFlip} label="Flip the spec’s card"><Ghost size={84} mood="smug" /><small>Flip me</small></Back> : (
          <div className="ghost-paper flip">
            <Sketch height={height} sketch={spec} focusType={focus || picked} label="What the spec says. Choose a piece to see its evidence." onPick={(t) => setPicked(t === picked ? null : t)} />
            {!ghost.sketch.blocks.length && <p className="hint">The spec doesn’t say what this looks like.</p>}
          </div>
        )}
        {!onFlip && ghost.leftOut.length > 0 && <p className="muted small">Also mentioned: {ghost.leftOut.map(label).join(', ')}</p>}
      </figure>
    </div>
    {!onFlip && <div className="proof" aria-live="polite">
      {picked ? <><strong>{ghost.evidence[picked].usual ? (s.site.ai ? 'Nobody wrote it down. The AI suggests:' : 'Nobody wrote it down, but it’s usual:') : SAYS[ghost.evidence[picked].says]} {label(picked)}</strong><Evidence items={ghost.evidence[picked].evidence} /></>
        : <p className="muted">{ghost.sketch.blocks.length ? (ghost.sketch.blocks.some((b) => b.usual) ? `Dashed pieces are ${s.site.ai ? 'the AI’s suggestions for' : 'usual for'} ${s.site.name.replace(/^./, (c) => c.toLowerCase())}.${ghost.sketch.blocks.every((b) => b.usual) ? ' Nobody wrote them down.' : ' The rest is written in your ticket or Confluence pages.'} Click a piece to see why.` : 'The ghost only knows what’s written in your ticket and matching Confluence pages. Click a piece to see the sentence.') : 'Nobody wrote it down, so your team decides.'}{s.confluence === 'unavailable' && ' Confluence could not be read, so this uses the ticket only.'}</p>}
    </div>}
  </>);
}

const SPEC = { yes: ['✓', 'Mentioned'], no: ['✕', 'Ruled out'], unclear: ['?', 'Contradictory'] };

// Everything at once, for anyone who wants to look back.
function Matrix({ s }) {
  const said = (q, id) => q.options.find((o) => o.id === id)?.text || (id === LATER ? 'Ask later' : 'Not sure');
  return (<>
    <div className="scroll">
      <table>
        <thead><tr><th scope="col">Piece</th>{s.entries.map((e, i) => <th scope="col" className="mid" key={e.id}><Avatar name={e.name} i={i} />{bare(e.name)}</th>)}<th scope="col" className="mid spec-col"><span className="avatar" aria-hidden="true">§</span>Spec</th><th scope="col">Decision</th></tr></thead>
        <tbody>
          {s.result.items.map((i) => (
            <tr key={i.type}>
              <th scope="row"><span className="req">{i.label}</span><Evidence items={i.evidence} /></th>
              {s.entries.map((e, n) => <td key={e.id} data-name={bare(e.name)} style={tint(n)} className="mid"><span className={i.drawnBy.includes(e.id) ? 'mark yes' : 'mark'} aria-label={i.drawnBy.includes(e.id) ? 'Drew it' : 'Did not draw it'}>{i.drawnBy.includes(e.id) ? '✓' : '–'}</span></td>)}
              <td data-name="Spec" className="mid spec-col"><span className={`mark ${i.says || 'none'}`} aria-label={i.usual ? 'Usual, but not written down' : i.says ? SPEC[i.says][1] : 'Not mentioned'}>{i.usual ? '≈' : i.says ? SPEC[i.says][0] : ''}</span></td>
              <td>{i.kind === 'agreed' ? 'Everyone agreed' : CHOICES[s.choices[i.type]] || 'Not yet'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <ul className="heard">{liveQuestions(s.questions, s.choices).map((q) => (
      <li key={q.key}><strong>{q.ask}</strong> {s.entries.filter((e) => q.answers[e.id]).map((e) => `${bare(e.name)}: ${said(q, q.answers[e.id])}`).join('. ')}.{s.choices[q.key] && ` Decision: ${said(q, s.choices[q.key])}.`}</li>
    ))}</ul>
  </>);
}

// One sentence per difference, so nobody has to read a table to decide.
function headline(i, of, site) {
  const n = i.drawnBy.length;
  if (i.usual && i.kind !== 'placement') return `${n ? `${n} of ${of}` : 'Nobody'} drew ${i.label}. ${site.ai ? `The AI would add it.` : `${site.name} usually have it.`}`;
  if (i.kind === 'against-spec') return `${n === of ? 'Everyone' : `${n} of ${of}`} drew ${i.label}. The spec says no.`;
  if (i.kind === 'nobody') return `Nobody drew ${i.label}. The spec asks for it.`;
  if (i.kind === 'unclear-spec') return `The spec contradicts itself about ${i.label}.`;
  if (i.kind === 'placement') return `Where should ${i.label} go?`;
  return `${n} of ${of} drew ${i.label}. Keep it?`;
}

function Decide({ s, item, act, busy }) {
  const off = !s.canAct || !!busy;
  const pick = (choice) => act('decide', { type: item.key, choice });
  if (item.q) {
    const { q } = item;
    const who = (id) => s.entries.map((e, i) => ({ ...e, i })).filter((e) => q.answers[e.id] === id);
    return (
      <div className="deal">
        <h1>{q.ask}</h1>
        {q.hint && <Evidence items={[q.hint]} />}
        <div className="picks">
          {q.options.map((o) => <button key={o.id} aria-pressed={s.choices[q.key] === o.id} disabled={off} onClick={() => pick(o.id)}>{o.text}<span className="who">{who(o.id).map((e) => <Avatar key={e.id} name={e.name} i={e.i} />)}<span className="sr">{who(o.id).map((e) => bare(e.name)).join(', ')}</span></span></button>)}
          <button aria-pressed={s.choices[q.key] === LATER} disabled={off} onClick={() => pick(LATER)}>Ask later<span className="who">{who(UNSURE).map((e) => <Avatar key={e.id} name={e.name} i={e.i} />)}</span></button>
        </div>
      </div>
    );
  }
  const { i } = item;
  const spec = { yes: 'in', no: 'out' }[i.says];
  return (
    <div className="deal">
      <h1>{headline(i, s.entries.length, s.site)}</h1>
      <Evidence items={i.evidence.slice(0, 1)} />
      <div className="picks">
        {i.options.map((o) => <button key={o} aria-pressed={s.choices[i.type] === o} disabled={off} onClick={() => pick(o)}>{CHOICES[o]}{o === spec && <span className="who"><span className="avatar spec-dot" title="The ghost’s pick" aria-label="The ghost’s pick">§</span></span>}</button>)}
      </div>
    </div>
  );
}

// What the ghost thinks of the thing on the table.
function quip(now) {
  if (!now) return ['happy', 'Look at that. We agree.'];
  if (now.q) return now.q.hint ? ['smug', 'Psst. Read the quote.'] : ['idle', 'Nobody ever told me.'];
  if (now.i.usual && now.i.kind !== 'placement') return ['smug', 'I’ve seen a lot of these.'];
  return { 'against-spec': ['smug', 'Did anyone read me?'], nobody: ['shocked', 'I did mention it!'], 'unclear-spec': ['shocked', 'Even I’m confused.'], placement: ['idle', 'Close. So close.'] }[now.i.kind]
    || (now.i.says === 'yes' ? ['smug', 'It’s in my notes.'] : ['idle', 'Don’t look at me. Nobody wrote it down.']);
}

function Reveal({ s, act, busy, problem, fresh, bet }) {
  // The spec's card stays face down until someone flips it, and nothing hints at it before then.
  const [met, setMet] = useState(!fresh);
  const [back, setBack] = useState(null);
  const list = [
    ...s.result.items.filter((i) => i.options.length).map((i) => ({ key: i.type, focus: i.type, i })),
    ...liveQuestions(s.questions, s.choices).filter((q) => q.kind !== 'agreed').map((q) => ({ key: q.key, focus: q.type, q })),
  ];
  const todo = list.filter((x) => !s.choices[x.key]);
  const now = list.find((x) => x.key === back) || todo[0];
  const at = now ? list.indexOf(now) : list.length;
  const bySpec = todo.filter((x) => x.i?.options.includes({ yes: 'in', no: 'out' }[x.i.says])).length;
  const decide = async (name, payload) => {
    play(payload?.choice === 'out' ? 'drop' : name === 'parkQuestions' || payload?.choice === LATER ? 'tick' : 'keep');
    if (await act(name, payload)) setBack(null);
  };
  // Every decision lands on everyone's drawing, so the team watches its pictures become one.
  const sketches = s.entries.map((e) => settleSketch(e.sketch, s.result.items, s.choices));
  const pieces = s.result.items.length;
  const agreed = s.result.items.filter((i) => !i.options.length || s.choices[i.type]).length;
  const bar = useCount(met ? Math.round((agreed / pieces) * 100) : s.result.score);
  const settled = met && !now;
  useEffect(() => { if (settled) play('win'); }, [settled]);
  const [mood, say] = met ? quip(now) : ['idle', 'Nobody asked me.'];
  const won = bet != null && s.result.score >= BETS[bet][1] && (bet === 0 || s.result.score < BETS[bet - 1][1]);
  const save = <button className="primary big" disabled={!s.canAct || !!busy} onClick={() => act('finish')}>{busy === 'finish' ? 'Saving…' : 'Save to Jira'}</button>;
  return (
    <main>
      {settled && list.length > 0 && <Confetti />}
      <section className="verdict play">
        <div className="meter"><Ghost mood={mood} say={say} size={78} /><div><strong className="num">{met ? `${agreed} of ${pieces}` : `${bar}%`}</strong><span>{met ? 'agreed' : 'alike'}</span></div><i style={{ '--fill': `${bar}%` }} /></div>
        <div className="talk" aria-live="polite">
        {!met ? <div className="deal"><h1>{bet == null ? `Only ${s.result.score}% alike.`.replace('Only 100', '100') : `${won ? 'Good bet.' : 'Bad bet.'} ${s.result.score}% alike.`}</h1><p>One card is still face down. It has read your ticket.</p></div>
          : now ? <>
            <Dots at={at} of={list.length} />
            <Decide key={now.key} s={s} item={now} act={decide} busy={busy} />
            <p className="quiet">
              {at > 0 && <button className="link" onClick={() => setBack(list[at - 1].key)}>Back</button>}
              {now.i && bySpec > 1 && s.canAct && <button className="link" disabled={!!busy} onClick={() => decide('followSpec')}>Go with the ghost on all {bySpec}</button>}
              {now.q && todo.length > 1 && s.canAct && <button className="link" disabled={!!busy} onClick={() => decide('parkQuestions')}>Ask all of these later</button>}
              {!s.canAct && <span>Only people who drew can decide.</span>}
            </p>
          </> : <div className="deal"><h1>{list.length ? 'Same picture. Finally.' : 'You all pictured the same thing.'}</h1><div className="actions">{save}{list.length > 0 && <button className="link" onClick={() => setBack(list.at(-1).key)}>Back</button>}</div></div>}
        </div>
      </section>
      {problem}
      <Gallery s={s} focus={met ? now?.focus : null} sketches={met ? sketches : null} onFlip={met ? null : () => { play('boo'); setMet(true); }} />
      {met && <details><summary>See everything in one table</summary><Matrix s={s} /></details>}
    </main>
  );
}

function Done({ s, act, busy, problem, again }) {
  const off = s.replies?.[0]?.ok === false;
  return (
    <main>
      <section className="verdict done">
        <Ghost mood={off ? 'shocked' : 'happy'} size={78} say={off ? 'Oh. One more round?' : 'My work here is done.'} /><div className="deal"><h1>Now everyone means the same thing.</h1><p>Saved to {s.issue.key}{s.labelled ? <> with the label <code>aligned</code></> : ''}.</p><Demo s={s} act={act} busy={busy} /><Brief s={s} /></div>
      </section>
      {problem}
      <BuildCheck s={s} act={act} busy={busy} />
      <details><summary>See the original drawings</summary><Gallery s={s} /><Matrix s={s} /></details>
      <p className="quiet"><button className="link" disabled={!!busy} onClick={again}>Play again</button></p>
    </main>
  );
}
