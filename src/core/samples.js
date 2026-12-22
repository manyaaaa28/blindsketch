import { layOut } from './ghost.js';
import { questionsFor } from './questions.js';

// Three made-up teammates so one person can try a full round. Always labelled as samples in the UI.
export function sampleEntries(spec) {
  const mentioned = Object.keys(spec).filter((t) => spec[t].says !== 'no');
  // Real teams miss things. The samples overlook one requirement so a solo round shows that too.
  const missed = mentioned.length > 2 ? mentioned.filter((t) => !['image', 'price', 'login', 'button', 'notify'].includes(t)).at(-1) : null;
  const yes = mentioned.filter((t) => t !== missed);
  // They also share one wrong guess, because a whole team can agree and still contradict the spec.
  const shared = Object.keys(spec).filter((t) => spec[t].says === 'no').slice(0, 1);
  const uniq = (a) => [...new Set(a)];
  const make = (n, name, types, strokes = []) => {
    const sketch = { blocks: layOut(uniq([...types, ...shared])).blocks, strokes };
    // They assume different things about most components, and agree on the last one.
    const raised = questionsFor(sketch);
    const answers = Object.fromEntries(raised.map((q, i) => [q.type, i === raised.length - 1 ? 'o0' : `o${n - 1}`]));
    return { id: `sample-${n}`, name, sample: true, sketch, answers };
  };
  return [
    make(1, 'Designer (sample)', ['title', ...yes.filter((_, i) => i % 2 === 0)], [[40, 440, 90, 432, 150, 444, 210, 434, 290, 442]]),
    make(2, 'Developer (sample)', ['title', 'login', ...yes.filter((_, i) => i % 2 === 1)]),
    make(3, 'Client (sample)', ['title', ...yes], [[60, 420, 80, 448, 130, 404]]),
  ];
}
