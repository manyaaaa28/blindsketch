// The drag-in pieces people can place. `words` are what we look for in tickets and pages.
export const W = 360;
export const H = 480;

export const BLOCKS = [
  { type: 'title', label: 'Heading', w: 200, h: 30, words: [] },
  { type: 'text', label: 'Text', w: 200, h: 44, words: [] },
  { type: 'image', label: 'Photo', w: 130, h: 96, words: ['photos?', 'images?', 'pictures?'] },
  { type: 'button', label: 'Button', w: 130, h: 38, words: ['buttons?'] },
  { type: 'heart', label: 'Save', w: 44, h: 44, words: ['save', 'saves', 'saved', 'favou?rites?', 'heart'] },
  { type: 'list', label: 'List', w: 220, h: 104, words: ['lists?'] },
  { type: 'search', label: 'Search', w: 220, h: 36, words: ['search', 'searches'] },
  { type: 'input', label: 'Form field', w: 200, h: 38, words: ['forms?', 'fields?'] },
  { type: 'login', label: 'Login', w: 170, h: 100, words: ['log ?in', 'log-in', 'sign ?in', 'sign-in', 'sign ?up', 'accounts?'] },
  { type: 'share', label: 'Share', w: 44, h: 44, words: ['shar(?:e|es|ed|ing|eable)'] },
  { type: 'cart', label: 'Cart', w: 44, h: 44, words: ['cart', 'basket', 'checkout'] },
  { type: 'price', label: 'Price', w: 84, h: 34, words: ['prices?', 'pricing'] },
  { type: 'notify', label: 'Alert', w: 44, h: 44, words: ['notif(?:y|ies|ications?)', 'alerts?', 'reminders?'] },
  { type: 'filter', label: 'Filter', w: 200, h: 34, words: ['filters?', 'sort', 'sorting'] },
  { type: 'chat', label: 'Chat', w: 150, h: 70, words: ['chat', 'comments?', 'messages?'] },
  { type: 'chart', label: 'Chart', w: 180, h: 100, words: ['charts?', 'graphs?', 'reports?'] },
  { type: 'calendar', label: 'Date', w: 120, h: 96, words: ['calendars?', 'dates?', 'schedule', 'appointments?', 'bookings?'] },
  { type: 'map', label: 'Map', w: 150, h: 100, words: ['maps?', 'locations?'] },
];

const byType = new Map(BLOCKS.map((b) => [b.type, b]));
export const blockOf = (type) => byType.get(type);
export const ZONES = ['top', 'middle', 'bottom'];

export function zoneOf(block) {
  const mid = block.y + blockOf(block.type).h / 2;
  return mid < H / 3 ? 'top' : mid < (2 * H) / 3 ? 'middle' : 'bottom';
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(n) || 0)));

export function placeBlock(type, x, y, id) {
  const def = blockOf(type);
  return { id, type, x: clamp(x, 0, W - def.w), y: clamp(y, 0, H - def.h) };
}

// Never trust what the browser sends: keep only known pieces, in bounds, in sane amounts.
export function cleanSketch(raw) {
  const blocks = (Array.isArray(raw?.blocks) ? raw.blocks : [])
    .filter((b) => b && byType.has(b.type))
    .slice(0, 30)
    .map((b, i) => placeBlock(b.type, b.x, b.y, `b${i}`));
  const strokes = (Array.isArray(raw?.strokes) ? raw.strokes : [])
    .filter((s) => Array.isArray(s) && s.length >= 4)
    .slice(0, 80)
    .map((s) => s.slice(0, s.length - (s.length % 2)).slice(0, 600)
      .map((n, i) => clamp(n, 0, i % 2 ? H : W)));
  return { blocks, strokes };
}
