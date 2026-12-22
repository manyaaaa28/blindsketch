import { useRef, useState } from 'react';
import { buildBrief } from '../../../src/core/brief.js';

// Jira's frame can block the clipboard API, so fall back to selecting the text, which has to be showing.
export async function copyText(field, show) {
  try { await navigator.clipboard.writeText(field.value); return true; } catch {
    show?.();
    field.select();
    return document.execCommand('copy');
  }
}

export default function Brief({ s }) {
  const [said, setSaid] = useState('');
  const box = useRef(null);
  const more = useRef(null);
  async function copy() {
    const ok = await copyText(box.current, () => { more.current.open = true; });
    setSaid(ok ? 'Copied. Paste it to whoever builds this.' : 'Press Ctrl+C to copy the selected text.');
  }
  return (
    <div className="brief">
      <button onClick={copy}>Copy the brief</button> <span role="status">{said}</span>
      <details ref={more}><summary>Read it</summary><textarea ref={box} aria-label="Brief to copy" rows="11" spellCheck="false" defaultValue={buildBrief(s)} /></details>
    </div>
  );
}
