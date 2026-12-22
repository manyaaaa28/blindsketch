// Turns the agreement into text you can hand to ChatGPT, Figma or a developer.
// It lists what is undecided too, so whoever draws it asks instead of guessing.
export function buildBrief({ issue, criteria, result }) {
  // Quote the spec only when the team followed it, or the brief would contradict itself.
  const quote = (type, says) => { const i = result.items.find((x) => x.type === type); return i?.says === says && !i.usual ? i.evidence[0]?.quote : null; };
  const line = (c, says, name) => `- ${name}${quote(c.type, says) ? `: "${quote(c.type, says)}"` : ''}`;
  const scope = criteria.filter((c) => !c.open && !c.behaviour);
  const out = (c) => c.text.startsWith('Does not include');
  const part = (title, rows) => (rows.length ? [`${title}\n${rows.join('\n')}`] : []);
  return [
    `Design this screen: ${issue.summary} (${issue.key})`,
    'Our team already agreed on the points below. Follow them exactly.',
    ...part('Include', scope.filter((c) => !out(c)).map((c) => line(c, 'yes', c.text.replace(/^Includes: /, '')))),
    ...part('Leave out, even if it seems useful', scope.filter(out).map((c) => line(c, 'no', c.text.replace(/^Does not include: /, '')))),
    ...part('How it behaves', criteria.filter((c) => c.behaviour).map((c) => `- ${c.text}`)),
    ...part('Not decided yet. Do not guess. Ask us', criteria.filter((c) => c.open).map((c) => `- ${c.text}`)),
  ].join('\n\n');
}
