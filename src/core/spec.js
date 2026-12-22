import { BLOCKS } from './blocks.js';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ndash: '–', mdash: '—' };

export function htmlToText(html) {
  return String(html || '')
    .replace(/<(br|\/p|\/li|\/h[1-6]|\/tr|\/td|\/div)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => (Number(n) <= 0x10ffff ? String.fromCodePoint(Number(n)) : ''))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .trim();
}

export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  const inner = (node.content || []).map(adfToText).join('');
  return ['paragraph', 'heading', 'listItem', 'tableCell'].includes(node.type) ? `${inner}\n` : inner;
}

const STOP = new Set('the and for with from that this into our your add adds simple new make build create should have will page'.split(' '));

export const mainWords = (title) => [...new Set((String(title || '').toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || []).filter((w) => !STOP.has(w)))];

// One shared word is not enough: "client" alone would pull in a VPN client setup guide.
export function sameTopic(ticketTitle, pageTitle) {
  const stems = (t) => new Set(mainWords(t).map((w) => w.replace(/s$/, '')));
  const page = stems(pageTitle);
  return [...stems(ticketTitle)].filter((w) => page.has(w)).length >= 2;
}

const NEG_BEFORE = /\b(?:no|not|without|never|don['’]?t|doesn['’]?t|shouldn['’]?t|mustn['’]?t|can['’]?t|won['’]?t|cannot|avoid|exclude|remove|skip)\b(?:\W+\w+){0,4}\W*$/i;
const NEG_AFTER = /^\W*(?:\w+\W+){0,2}?(?:(?:is|are)\s+not|isn['’]?t|aren['’]?t|not)\s+(?:needed|required|allowed|necessary|in scope)\b|^\W*(?:\w+\W+){0,2}?(?:is|are)\s+out of scope\b/i;

// Finds where the ticket or a page talks about a piece, and whether it says yes or no to it.
export function readSpec(sources) {
  const out = {};
  for (const block of BLOCKS) {
    if (!block.words.length) continue;
    const re = new RegExp(`\\b(?:${block.words.join('|')})\\b`, 'i');
    const found = { yes: null, no: null };
    for (const src of sources) {
      for (const line of src.text.split(/(?<=[.!?])\s+|\n+/)) {
        const m = re.exec(line);
        if (!m) continue;
        // Only the clause around the word counts, so "No login, but add share" reads correctly.
        const before = line.slice(0, m.index).split(/[,;:]|\bbut\b/i).pop();
        const after = line.slice(m.index + m[0].length).split(/[,;:]|\bbut\b/i)[0];
        const kind = NEG_BEFORE.test(before) || NEG_AFTER.test(after) ? 'no' : 'yes';
        found[kind] ||= { quote: line.trim().slice(0, 200), title: src.title, url: src.url || null };
      }
    }
    if (found.yes || found.no) {
      out[block.type] = {
        says: found.yes && found.no ? 'unclear' : found.yes ? 'yes' : 'no',
        evidence: [found.yes, found.no].filter(Boolean),
      };
    }
  }
  return out;
}
