import { useRef, useState } from 'react';
import { openUrl } from './backend.js';
import { copyText } from './Brief.jsx';

// One click from an agreement to something a client can hold.
export default function Demo({ s, act, busy }) {
  const [said, setSaid] = useState('');
  const link = useRef(null);
  if (!s.demo) {
    return (
      <div className="demo">
        <button className="primary big" disabled={!s.canAct || !!busy} onClick={() => act('shareDemo')}>{busy === 'shareDemo' ? 'Building it…' : 'Make a demo site'}</button>
        <p>Anyone with the link can open it, no login. It shows the title and sample data only.{s.site?.ai && ' AI wrote the sample text, so read it before you share.'}</p>
      </div>
    );
  }
  return (
    <div className="demo">
      <div className="linkbox">
        <input ref={link} type="text" readOnly value={s.demo} aria-label="Demo site link" onFocus={(e) => e.target.select()} />
        <button className="primary" onClick={() => openUrl(s.demo)}>Open it</button>
        <button onClick={async () => setSaid(await copyText(link.current) ? 'Copied.' : 'Press Ctrl+C to copy.')}>Copy link</button>
      </div>
      <p><span role="status">{said || 'Anyone with this link can open the demo.'}</span> {s.canAct && <button className="link" disabled={!!busy} onClick={() => { setSaid(''); act('unshareDemo'); }}>Turn off the link</button>}</p>
      <ul className="replies" aria-live="polite">
        {s.replies.length ? s.replies.map((r) => <li key={r.id} className={r.ok ? 'yes' : 'no'}><b>{r.ok ? 'Yes, this is what I meant.' : 'Something’s off:'}</b> {r.note && `“${r.note}”`}</li>)
          : <li>Your client can answer “Is this what you meant?” on the page. Their answer appears here.</li>}
      </ul>
    </div>
  );
}
