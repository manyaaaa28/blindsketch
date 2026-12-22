import { BLOCKS, blockOf } from './blocks.js';

// Every component hides a decision that people rarely say out loud. Placing one raises its question.
// `look` finds lines that may already answer it, so the team can check before deciding again.
const BANK = {
  cart: ['An item sells out while it is in someone’s cart. What happens?', ['It is removed', 'It stays, marked sold out', 'It was reserved for them'], 'sold out|out of stock|reserve[ds]?'],
  price: ['A price changes after someone has seen it. Which one counts?', ['The new price', 'The price they saw', 'Show both'], 'chang(?:e|es|ed)|old|new|update[ds]?'],
  share: ['Who can open something that was shared?', ['Anyone with the link', 'Only people signed in', 'Only people invited'], 'anyone|public|private|invited?|only'],
  chart: ['How fresh are the numbers in the chart?', ['Live', 'Updated daily', 'Only when refreshed'], 'live|real.?time|daily|hourly|refresh(?:ed)?'],
  list: ['There are 500 items in the list. What do people see?', ['A few, then load more', 'All of them', 'Only the newest'], 'load more|per page|newest|latest|all|first \\d+'],
  heart: ['Someone saves this, then opens it on another device. Is it there?', ['Yes, everywhere', 'Only on the first device', 'Only after signing in'], 'devices?|sync|everywhere|browser'],
  login: ['Someone enters the wrong password five times. What happens?', ['Locked for a while', 'They can keep trying', 'They must reset it'], 'wrong|lock(?:ed)?|reset|attempts?|forg[eo]t'],
  calendar: ['Two people pick the same date. What happens?', ['First one gets it', 'Both are allowed', 'Someone approves it'], 'same|double|conflicts?|approv(?:e|es|al)'],
  input: ['Someone leaves with the form half filled in. What happens?', ['It is kept as a draft', 'It is lost', 'They are warned first'], 'drafts?|required|optional|lost|warn(?:ed)?'],
  notify: ['Someone finds the alerts annoying. What can they do?', ['Turn them all off', 'Choose which ones', 'Nothing, they are required'], 'turn off|opt.?out|mute|settings|preferences'],
  search: ['A search finds nothing. What do people see?', ['A short message', 'Similar results', 'Everything'], 'no results|nothing|similar|empty'],
  filter: ['Someone sets a filter and comes back tomorrow. Is it still on?', ['Yes, remembered', 'No, it resets', 'Only if they save it'], 'remember(?:ed)?|reset|default'],
  image: ['There is no photo. What shows instead?', ['A placeholder', 'Just the text', 'A photo is required'], 'placeholder|required|missing|without'],
  button: ['Someone presses the button twice by accident. What happens?', ['Only the first counts', 'It runs twice', 'It asks to confirm'], 'twice|double|confirm|undo'],
  chat: ['A message arrives and nobody is there to answer. What happens?', ['An automatic reply', 'It waits', 'It becomes an email'], 'offline|automatic|hours|away'],
  map: ['Someone refuses to share their location. What happens?', ['They type an address', 'A default place shows', 'The map is hidden'], 'permission|address|default|refuse'],
};
const ORDER = Object.keys(BANK);
const MAX = 3; // Enough to surprise people without turning the game into a form.
export const UNSURE = 'unsure';
export const LATER = 'later';

export function questionOf(type) {
  const q = BANK[type];
  return q && { type, label: blockOf(type).label, ask: q[0], options: q[1].map((text, i) => ({ id: `o${i}`, text })) };
}

// The few questions a wireframe raises, riskiest first.
export function questionsFor(sketch) {
  const placed = new Set(sketch.blocks.map((b) => b.type));
  return ORDER.filter((t) => placed.has(t)).slice(0, MAX).map(questionOf);
}

export function cleanAnswers(sketch, raw) {
  const out = {};
  for (const q of questionsFor(sketch)) {
    const a = raw?.[q.type];
    if (a === UNSURE || q.options.some((o) => o.id === a)) out[q.type] = a;
  }
  return out;
}

export function readHints(sources) {
  const out = {};
  for (const { type, words } of BLOCKS) {
    if (!BANK[type]) continue;
    const topic = new RegExp(`\\b(?:${words.join('|')})\\b`, 'i');
    const look = new RegExp(`\\b(?:${BANK[type][2]})\\b`, 'i');
    for (const src of sources) {
      const line = src.text.split(/(?<=[.!?])\s+|\n+/).find((l) => topic.test(l) && look.test(l));
      if (line) { out[type] = { quote: line.trim().slice(0, 200), title: src.title, url: src.url || null }; break; }
    }
  }
  return out;
}

export function compareAnswers(entries, hints) {
  return ORDER.flatMap((type) => {
    const answers = Object.fromEntries(entries.filter((e) => e.answers?.[type]).map((e) => [e.id, e.answers[type]]));
    const given = Object.values(answers);
    if (!given.length) return [];
    const same = given.length > 1 && given[0] !== UNSURE && given.every((a) => a === given[0]);
    return [{ ...questionOf(type), key: `q-${type}`, answers, kind: same ? 'agreed' : given.length === 1 ? 'single' : 'split', hint: hints[type] || null }];
  });
}

// A question stops mattering once the team leaves its component out.
export const liveQuestions = (questions, choices) => questions.filter((q) => choices[q.type] !== 'out');
export const openQuestions = (questions, choices) => liveQuestions(questions, choices).filter((q) => q.kind !== 'agreed' && !choices[q.key]);

export function answerCriteria(questions, choices) {
  return liveQuestions(questions, choices).map((q) => {
    const pick = q.kind === 'agreed' ? Object.values(q.answers)[0] : choices[q.key];
    return pick === LATER
      ? { type: q.key, keep: true, open: true, text: q.ask }
      : { type: q.key, keep: true, behaviour: true, text: `${q.ask} ${q.options.find((o) => o.id === pick).text}.` };
  });
}
