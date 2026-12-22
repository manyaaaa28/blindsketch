import { BLOCKS, blockOf } from './blocks.js';

// The agent does the thinking, this decides what is allowed in. Agents only send text, and that text can be
// messy or wrong, so nothing is used until it has been cut down to known pieces and short, plain strings.
export const PIECES = BLOCKS.filter((b) => b.type !== 'title').map((b) => b.label);
const COLOURS = ['#a03a64', '#a63d14', '#0b6b74', '#3f4a12', '#1b5a7d', '#4b3f9e', '#2f5d3a', '#7a2c86', '#1f5673'];

const plain = (t, max) => String(t ?? '').replace(/[\p{Cc}<>*_`#]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
const rowsOf = (t) => String(t ?? '').split(/\r?\n|\\n/).map((l) => l.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, '').split('|').map((c) => c.trim())).filter((r) => r[0]);
const typeOf = (name) => { const n = plain(name, 30).toLowerCase(); return BLOCKS.find((b) => b.type !== 'title' && (b.label.toLowerCase() === n || b.type === n))?.type; };

// Returns { plan, ignored } or { problem } with words the agent can act on.
export function cleanPlan(raw = {}) {
  const needs = [];
  const ignored = [];
  for (const [piece, name, why] of rowsOf(raw.pieces)) {
    const type = typeOf(piece);
    if (!type) ignored.push(plain(piece, 40));
    else if (needs.length < 7 && !needs.some(([t]) => t === type)) needs.push([type, plain(name, 28) || blockOf(type).label, plain(why, 140) || 'Visitors usually expect it.']);
  }
  if (needs.length < 3) return { problem: `Send at least 3 pieces, one per line, as "Piece | Name | Reason". Piece must be one of: ${PIECES.join(', ')}.` };
  const items = rowsOf(raw.offers).filter((r) => r.length >= 2).slice(0, 8).map(([pic, name, detail, price, group]) => {
    const g = plain(group, 18);
    return [/\p{Extended_Pictographic}/u.test(pic) ? [...new Intl.Segmenter().segment(pic)][0].segment : '•', plain(name, 40), plain(detail, 50),
      Math.min(1e7, Math.max(0, Math.round(Number(String(price ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/)?.[0]) || 0))), !g || /^all$/i.test(g) ? 'Popular' : g];
  }).filter((r) => r[1]);
  if (items.length < 3) return { problem: 'Send at least 3 offers, one per line, as "Emoji | Name | Short detail | Price number | Group".' };
  const money = String(raw.offers ?? '').match(/[₹€£¥$]/)?.[0] || '$';
  const kind = plain(raw.kind, 40).replace(/\s*web ?sites?$/i, '') || 'These';
  const name = `${kind.charAt(0).toUpperCase()}${kind.slice(1)} websites`;
  const icon = String(raw.icon ?? '').match(/\p{Extended_Pictographic}/u) ? [...new Intl.Segmenter().segment(String(raw.icon).trim())][0].segment : items[0][0];
  return {
    ignored,
    plan: {
      ai: true, name, money, needs, items, pic: icon, colour: COLOURS[[...name].reduce((n, c) => n + c.codePointAt(0), 0) % COLOURS.length],
      brand: plain(raw.siteName, 40) || 'Your Business', line: plain(raw.headline, 60) || 'Good work, done properly.', about: plain(raw.about, 140) || 'Tell us what you need.',
      section: plain(raw.sectionName, 30) || 'What we offer', action: plain(raw.buttonText, 24) || 'Get started',
    },
  };
}
