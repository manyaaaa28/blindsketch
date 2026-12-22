import { useEffect, useState } from 'react';
import { askAgent, call, rovoReady } from './backend.js';
import Ghost from './Ghost.jsx';
import { play } from './sound.js';

// Hands the idea to the Rovo agent and waits for the plan it saves. Drawing never depends on it.
export default function Planner({ known, ticket, onDraw, busy, disabled, children }) {
  const [ready, setReady] = useState(false);
  const [key, setKey] = useState(null);
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState(false);
  useEffect(() => { rovoReady().then(setReady, () => setReady(false)); }, []);
  // The ticket may already have a plan, for example after a refresh or straight from the Rovo chat.
  useEffect(() => { if (known) call('plan', { issueKey: known }).then((p) => { if (p) { setKey(known); setPlan(p); } }, () => {}); }, [known]);
  useEffect(() => {
    if (!key || plan) return undefined;
    const t = setInterval(() => call('plan', { issueKey: key }).then((p) => { if (p) { setPlan(p); play('win'); } }, () => {}), 2500);
    return () => clearInterval(t);
  }, [key, plan]);

  async function ask() {
    setAsking(true); setError('');
    try {
      const k = key || await ticket();
      setKey(k);
      await askAgent(k);
    } catch (e) { setError(e.message || 'Rovo did not open. You can still draw.'); }
    setAsking(false);
  }
  const off = busy || asking || disabled;
  if (!key) {
    return (<>
      <div className="try">
        {ready && <button className="primary big" disabled={off} onClick={ask}>{asking ? 'Waking the ghost…' : 'Plan it with AI'}</button>}
        <button className={ready ? 'big ghostly' : 'primary big'} disabled={off} onClick={() => onDraw(null)}>{busy ? 'Getting your page…' : 'Draw now'}</button>
        {children}
      </div>
      {error && <p role="alert">{error}</p>}
    </>);
  }
  return (
    <div className="planner" role="status">
      <Ghost size={64} mood={plan ? 'happy' : 'idle'} />
      <div>
        {plan ? <>
          <strong>The ghost has {plan.needs.length} ideas.</strong>
          <p>They stay sealed until you flip its card, so draw what you picture first.</p>
          <details><summary>Peek anyway</summary><ul>{plan.needs.map(([type, name, why]) => <li key={type}><b>{name}</b> {why}</li>)}</ul></details>
        </> : <><strong>Rovo is thinking about {key}…</strong><p>Its plan opens in the Rovo chat. Read it and press <b>Confirm</b> there. No chat? Click <b>Ask Rovo</b> at the top of Jira.</p></>}
        {error && <p role="alert">{error}</p>}
        <div className="try">
          <button className={plan ? 'primary big' : 'big ghostly'} disabled={off} onClick={() => onDraw(key)}>{busy ? 'Getting your page…' : plan ? 'Draw now' : 'Skip and draw'}</button>
          {!plan && <button className="link" disabled={off} onClick={ask}>Open Rovo again</button>}
        </div>
      </div>
    </div>
  );
}
