// Used until someone types their own. It is shown in the box, so nothing about the example is hidden.
export const EXAMPLE = 'I want a website for my salon.';

// The first sentence names the ticket. Every sentence goes in the description, which is what the spec reads.
export function ticketFrom(idea) {
  const text = String(idea || '').replace(/[ \t]+/g, ' ').trim().slice(0, 2000) || EXAMPLE;
  const lines = text.split(/(?<=[.!?])\s+|\n+/).map((l) => l.trim()).filter(Boolean);
  // "I want to build a website" names the ticket "A website". A wish like "I want to see orders" stays whole.
  const bare = lines[0].replace(/[.!?]+$/, '').replace(/^(?:hi|hey|hello)[,!\s]+/i, '').replace(/^(?:i|we)(?:\s+(?:want|need)|['’]d like|\s+would like)\s+(?:to\s+(?:build|make|create|have|get)\s+)?(?=an?\s|the\s|my\s|our\s)/i, '');
  const first = bare.charAt(0).toUpperCase() + bare.slice(1);
  return { summary: first.length > 90 ? `${first.slice(0, 87).replace(/\s+\S*$/, '')}…` : first, lines };
}
