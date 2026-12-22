import { H, W, blockOf, placeBlock } from './blocks.js';

// Lays pieces out left to right in rows. Whatever does not fit on the paper is returned, not squashed in.
export function layOut(types) {
  let x = 24;
  let y = 18;
  let row = 0;
  const blocks = [];
  const leftOut = [];
  for (const t of types) {
    const d = blockOf(t);
    let [nx, ny, nrow] = [x, y, row];
    if (nx + d.w > W - 12) { nx = 24; ny += nrow + 14; nrow = 0; }
    if (ny + d.h > H - 8) { leftOut.push(t); continue; }
    blocks.push(placeBlock(t, nx, ny, `b${blocks.length}`));
    [x, y, row] = [nx + d.w + 16, ny, Math.max(nrow, d.h)];
  }
  return { blocks, leftOut };
}

// The spec joins the reveal as one more participant. It draws only what the ticket or its pages
// actually say. Positions are ours, because text rarely says where something goes.
export function ghostOf(entries, spec) {
  const types = Object.keys(spec);
  const { blocks, leftOut } = layOut(types);
  const clear = types.filter((t) => spec[t].says !== 'unclear');
  const has = (e, t) => e.sketch.blocks.some((b) => b.type === t);
  let right = 0;
  for (const e of entries) for (const t of clear) if (has(e, t) === (spec[t].says === 'yes')) right++;
  const total = entries.length * clear.length;
  return {
    sketch: { blocks: blocks.map((b) => ({ ...b, says: spec[b.type].says, usual: !!spec[b.type].usual })), strokes: [] },
    leftOut,
    evidence: spec,
    // How often a person's drawing matched something the spec is clear about. Null when it says nothing clear.
    score: total ? Math.round((right / total) * 100) : null,
    // Things the whole team got wrong together: the ones nobody in the room would have caught.
    blindSpots: clear.filter((t) => entries.every((e) => has(e, t) !== (spec[t].says === 'yes')))
      .map((t) => ({ type: t, label: blockOf(t).label, says: spec[t].says })),
  };
}
