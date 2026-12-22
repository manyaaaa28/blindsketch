import { useEffect, useRef, useState } from 'react';
import { BLOCKS, H, W, blockOf, placeBlock } from '../../../src/core/blocks.js';
import { freeSpot } from '../../../src/core/match.js';
import Sketch, { PieceIcon } from './Sketch.jsx';
import Ghost from './Ghost.jsx';
import { play } from './sound.js';

const SECONDS = 60;
const FIRST = ['title', 'list', 'calendar', 'search', 'button', 'image', 'login', 'price', 'notify'];
const EASY = [...FIRST.map(blockOf), ...BLOCKS.filter((b) => !FIRST.includes(b.type))];
const EMPTY = { blocks: [], strokes: [] };

export default function Board({ initial, onSubmit, busy }) {
  const [sketch, setSketch] = useState(initial || EMPTY);
  const [past, setPast] = useState([]);
  const [tool, setTool] = useState('move');
  const [selected, setSelected] = useState(null);
  const [left, setLeft] = useState(SECONDS);
  const [begun, setBegun] = useState(false);
  const [more, setMore] = useState(false);
  const svg = useRef(null);
  const drag = useRef(null);
  const nextId = useRef(1000);

  // The clock waits for the first mark, so nobody loses time finding their way around.
  if (!begun && (sketch.blocks.length || sketch.strokes.length)) setBegun(true);
  useEffect(() => {
    if (!begun) return undefined;
    const end = Date.now() + SECONDS * 1000;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (!s) clearInterval(t);
    }, 250);
    return () => clearInterval(t);
  }, [begun]);

  const locked = left === 0;
  useEffect(() => { if (begun && left <= 5) play('tick'); }, [begun, left]);
  const n = sketch.blocks.length;
  // It must never hint at what the spec says while people are still drawing.
  const say = locked ? 'Pencils down.' : left <= 10 ? 'Tick tock.' : !n ? 'Go on. I won’t peek.' : n < 3 ? 'Interesting…' : n < 6 ? 'Is that everything?' : 'Bold. Very bold.';
  const remember = () => setPast((p) => [...p.slice(-40), sketch]);
  const point = (e) => {
    const r = svg.current.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };
  function add(type, at) {
    if (locked || sketch.blocks.length >= 30) return;
    const d = blockOf(type);
    // Dropped pieces go where you let go. Clicked ones take the first clear space from the top.
    const id = `n${nextId.current++}`;
    const b = at ? placeBlock(type, at[0] - d.w / 2, at[1] - d.h / 2, id) : { ...freeSpot(type, { x: 24, y: 20 }, sketch.blocks), id };
    remember();
    play('pop');
    setSketch((s) => ({ ...s, blocks: [...s.blocks, b] }));
    setSelected(b.id);
    setTool('move');
  }
  function down(e) {
    if (locked) return;
    const p = point(e);
    if (tool === 'pen') {
      if (sketch.strokes.length >= 80) return;
      remember();
      drag.current = { pen: true };
      setSketch((s) => ({ ...s, strokes: [...s.strokes, p.map(Math.round)] }));
    } else {
      const id = e.target.closest('[data-block]')?.dataset.block;
      setSelected(id || null);
      if (!id) return;
      const b = sketch.blocks.find((x) => x.id === id);
      drag.current = { id, dx: p[0] - b.x, dy: p[1] - b.y, before: sketch, moved: false };
    }
    svg.current.setPointerCapture(e.pointerId);
  }
  function move(e) {
    const d = drag.current;
    if (!d || locked) return;
    const p = point(e);
    if (d.pen) {
      setSketch((s) => {
        const line = s.strokes.at(-1);
        if (line.length >= 600 || Math.hypot(line.at(-2) - p[0], line.at(-1) - p[1]) < 3) return s;
        return { ...s, strokes: [...s.strokes.slice(0, -1), [...line, ...p.map(Math.round)]] };
      });
      return;
    }
    if (!d.moved) { d.moved = true; setPast((q) => [...q.slice(-40), d.before]); }
    setSketch((s) => ({ ...s, blocks: s.blocks.map((b) => (b.id === d.id ? placeBlock(b.type, p[0] - d.dx, p[1] - d.dy, b.id) : b)) }));
  }
  const up = () => { drag.current = null; };
  function remove() {
    if (!selected || locked) return;
    remember();
    setSketch((s) => ({ ...s, blocks: s.blocks.filter((b) => b.id !== selected) }));
    setSelected(null);
  }
  function key(e) {
    if (!selected || locked) return;
    const step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
    if (step) {
      e.preventDefault();
      remember();
      setSketch((s) => ({ ...s, blocks: s.blocks.map((b) => (b.id === selected ? placeBlock(b.type, b.x + step[0], b.y + step[1], b.id) : b)) }));
    } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(); }
  }

  return (
    <div className="board">
      <div className="palette" role="group" aria-label="Components to place">
        {(more ? EASY : EASY.slice(0, FIRST.length)).map((b) => (
          <button key={b.type} className="chip" disabled={locked} onClick={() => add(b.type)} draggable={!locked}
            onDragStart={(e) => e.dataTransfer.setData('text/plain', b.type)}>
            <PieceIcon type={b.type} />{b.label}
          </button>
        ))}
        <button className="link more" onClick={() => setMore(!more)}>{more ? 'Fewer pieces' : 'More pieces'}</button>
      </div>
      <div className="paper" tabIndex={0} onKeyDown={key} aria-label="Wireframe canvas. Use arrow keys to move the selected component and Delete to remove it."
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); const t = e.dataTransfer.getData('text/plain'); if (blockOf(t)) add(t, point(e)); }}>
        <Sketch sketch={sketch} selected={selected} svgRef={svg} label="Your wireframe" style={{ cursor: locked ? 'default' : tool === 'pen' ? 'crosshair' : 'default', touchAction: 'none' }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        {!sketch.blocks.length && !sketch.strokes.length && <p className="hint"><strong>What do you picture?</strong><br />Click a piece to add it. Drag to move.<br />The clock starts with your first piece.</p>}
      </div>
      <aside className="tools">
        <div className={left <= 10 ? 'timer low' : 'timer'} role="timer" style={{ '--fill': `${(left / SECONDS) * 100}%` }}>{left}<small>{locked ? 'time’s up' : begun ? 'seconds left' : 'seconds'}</small><i /></div>
        <div className="edit">
          <button aria-pressed={tool === 'pen'} disabled={locked} onClick={() => { setTool(tool === 'pen' ? 'move' : 'pen'); setSelected(null); }}>Pen</button>
          <button disabled={!past.length || locked} onClick={() => { setSketch(past.at(-1)); setPast(past.slice(0, -1)); setSelected(null); }}>Undo</button>
          <button disabled={!selected || locked} onClick={remove}>Remove</button>
        </div>
        <button className="primary big" disabled={busy || !sketch.blocks.length} onClick={() => onSubmit(sketch)}>{busy ? 'Saving…' : 'Done'}</button>
        <Ghost size={72} mood={left <= 10 ? 'shocked' : n > 5 ? 'smug' : 'idle'} say={say} />
        {locked && !sketch.blocks.length && <button onClick={() => onSubmit(null)}>Try again</button>}
      </aside>
    </div>
  );
}
