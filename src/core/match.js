import { BLOCKS, W, blockOf, placeBlock, zoneOf } from './blocks.js';

const typesOf = (s) => new Set(s.sketch.blocks.map((b) => b.type));

function overlap(a, b) {
  const all = new Set([...a, ...b]);
  if (!all.size) return 1;
  return [...all].filter((t) => a.has(t) && b.has(t)).length / all.size;
}

// Average overlap between every pair of drawings: 100 means everyone placed the same pieces.
export function agreement(entries) {
  const sets = entries.map(typesOf);
  let sum = 0;
  let pairs = 0;
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++) { sum += overlap(sets[i], sets[j]); pairs++; }
  }
  return pairs ? Math.round((sum / pairs) * 100) : null;
}

export function compare(entries, spec = {}) {
  const items = [];
  for (const { type, label } of BLOCKS) {
    const drawn = entries.filter((e) => typesOf(e).has(type));
    const said = spec[type] || null;
    if (!drawn.length && (!said || said.says === 'no')) continue;
    const missing = entries.filter((e) => !typesOf(e).has(type));
    const zones = {};
    for (const e of drawn) zones[e.id] = zoneOf(e.sketch.blocks.find((b) => b.type === type));
    let kind;
    if (said?.says === 'no') kind = 'against-spec';
    else if (said?.says === 'unclear') kind = 'unclear-spec';
    else if (!drawn.length) kind = 'nobody';
    else if (missing.length) kind = 'split';
    else if (new Set(Object.values(zones)).size > 1) kind = 'placement';
    else kind = 'agreed';
    items.push({
      type, label, kind, zones,
      drawnBy: drawn.map((e) => e.id),
      missedBy: missing.map((e) => e.id),
      says: said?.says || null,
      usual: !!said?.usual,
      evidence: said?.evidence || [],
      options: kind === 'agreed' ? [] : kind === 'placement' ? ['top', 'middle', 'bottom', 'out'] : ['in', 'out'],
    });
  }
  const order = ['against-spec', 'nobody', 'unclear-spec', 'split', 'placement', 'agreed'];
  items.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return { score: agreement(entries), items };
}

const ZONE_Y = { top: 24, middle: 190, bottom: 370 };

// Start from the drawing closest to everyone else's, then apply what the team decided.
export function buildAgreed(entries, items, decisions) {
  const base = [...entries].sort((a, b) => closeness(b, entries) - closeness(a, entries))[0];
  let blocks = [...base.sketch.blocks];
  for (const item of items) {
    const choice = item.kind === 'agreed' ? 'in' : decisions[item.type];
    const has = blocks.some((b) => b.type === item.type);
    if (choice === 'out') blocks = blocks.filter((b) => b.type !== item.type);
    else if (!has) {
      const donor = entries.flatMap((e) => e.sketch.blocks).find((b) => b.type === item.type);
      blocks.push(freeSpot(item.type, donor, blocks));
    } else if (ZONE_Y[choice] !== undefined) {
      const old = blocks.find((b) => b.type === item.type);
      if (zoneOf(old) !== choice) {
        const rest = blocks.filter((b) => b !== old);
        blocks = [...rest, freeSpot(item.type, { x: old.x, y: ZONE_Y[choice] }, rest, choice)];
      }
    }
  }
  return { blocks: blocks.map((b, i) => ({ ...b, id: `b${i}` })), strokes: base.sketch.strokes };
}

const closeness = (e, all) => all.reduce((n, o) => (o === e ? n : n + overlap(typesOf(e), typesOf(o))), 0);

function hits(a, b) {
  const A = blockOf(a.type);
  const B = blockOf(b.type);
  return a.x < b.x + B.w && b.x < a.x + A.w && a.y < b.y + B.h && b.y < a.y + A.h;
}

export function freeSpot(type, want, blocks, zone) {
  const start = placeBlock(type, want?.x ?? (W - blockOf(type).w) / 2, want?.y ?? 210, 'new');
  const spots = [start];
  for (let y = 8; y < 470; y += 12) for (let x = 12; x < W - 40; x += 28) spots.push(placeBlock(type, x, y, 'new'));
  const dist = (s) => Math.hypot(s.x - start.x, s.y - start.y);
  return spots
    .filter((s) => (!zone || zoneOf(s) === zone) && !blocks.some((b) => hits(s, b)))
    .sort((a, b) => dist(a) - dist(b))[0] || start;
}

export function criteria(items, decisions) {
  return items.map((i) => {
    const choice = i.kind === 'agreed' ? 'in' : decisions[i.type];
    const where = ['top', 'middle', 'bottom'].includes(choice) ? `, in the ${choice} part of the screen` : '';
    return { type: i.type, keep: choice !== 'out', text: choice === 'out' ? `Does not include: ${i.label}` : `Includes: ${i.label}${where}` };
  });
}

// Each drawing with the team's decisions applied so far: `gone` pieces are leaving, `joined` ones are new.
// Once everything is settled every drawing holds the same pieces.
export function settleSketch(sketch, items, choices) {
  const blocks = sketch.blocks.map((b) => (choices[b.type] === 'out' ? { ...b, gone: true } : b));
  for (const i of items) {
    const choice = choices[i.type];
    if (!choice || choice === 'out' || blocks.some((b) => b.type === i.type)) continue;
    blocks.push({ ...freeSpot(i.type, null, blocks.filter((b) => !b.gone)), id: `join-${i.type}`, joined: true });
  }
  return { ...sketch, blocks };
}
