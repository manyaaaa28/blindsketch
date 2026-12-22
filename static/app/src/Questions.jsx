import { useState } from 'react';
import { UNSURE } from '../../../src/core/questions.js';

export default function Questions({ questions, busy, onDone }) {
  const [answers, setAnswers] = useState({});
  const [at, setAt] = useState(0);
  const q = questions[at];
  function answer(id) {
    const next = { ...answers, [q.type]: id };
    setAnswers(next);
    if (at + 1 < questions.length) setAt(at + 1); else onDone(next);
  }
  return (
    <section className="quiz">
      <Dots at={at} of={questions.length} />
      <div key={q.type} className="deal">
        <h1>{q.ask}</h1>
        <div className="picks">
          {q.options.map((o) => <button key={o.id} disabled={busy} aria-pressed={answers[q.type] === o.id} onClick={() => answer(o.id)}>{o.text}</button>)}
        </div>
      </div>
      <p className="quiet">
        {at > 0 && <button className="link" disabled={busy} onClick={() => setAt(at - 1)}>Back</button>}
        <button className="link" disabled={busy} onClick={() => answer(UNSURE)}>Not sure</button>
        {busy && <span role="status">Saving…</span>}
      </p>
    </section>
  );
}

export function Dots({ at, of }) {
  return <div className="dots" role="img" aria-label={`${Math.min(at + 1, of)} of ${of}`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < at ? 'past' : i === at ? 'here' : ''} />)}</div>;
}
