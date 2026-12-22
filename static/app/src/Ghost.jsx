import { useEffect, useRef, useState } from 'react';
import { isMuted, setMuted } from './sound.js';

const MOUTH = { idle: 'M42 64q8 5 16 0', smug: 'M41 65q12 6 18-4', happy: 'M38 61q12 16 24 0z', shocked: 'M50 60a5 6 0 100 12 5 6 0 000-12z' };

// The spec, as somebody in the room: it has read the ticket, and it watches what you do.
export default function Ghost({ mood = 'idle', say, size = 84 }) {
  const eyes = useRef(null);
  useEffect(() => {
    const look = (e) => {
      const box = eyes.current?.ownerSVGElement.getBoundingClientRect();
      if (!box) return;
      const dx = e.clientX - (box.left + box.width / 2); const dy = e.clientY - (box.top + box.height / 2);
      const d = Math.hypot(dx, dy) || 1; const k = Math.min(1, d / 120);
      eyes.current.setAttribute('transform', `translate(${(dx / d) * 6 * k} ${(dy / d) * 5 * k})`);
    };
    window.addEventListener('pointermove', look);
    return () => window.removeEventListener('pointermove', look);
  }, []);
  return (
    <span className={`ghost ${mood}`}>
      {say && <span key={say} className="bubble">{say}</span>}
      <svg viewBox="0 0 100 108" width={size} height={size * 1.08} aria-hidden="true">
        <path className="body" d="M10 98V48a40 40 0 0180 0v50l-13-10-14 10-13-10-13 10-14-10z" />
        <circle cx="26" cy="60" r="6" className="cheek" /><circle cx="74" cy="60" r="6" className="cheek" />
        <g className="blink"><g ref={eyes}><ellipse cx="37" cy="44" rx="6" ry="8.5" /><ellipse cx="63" cy="44" rx="6" ry="8.5" /></g></g>
        <path className="mouth" d={MOUTH[mood]} />
      </svg>
    </span>
  );
}

const BITS = ['#1868db', '#c25100', '#1f845a', '#ae4787', '#e2b203', '#8270db'];
export function Confetti() {
  const [bits] = useState(() => Array.from({ length: 70 }, (_, i) => ({ left: `${Math.random() * 100}%`, background: BITS[i % 6], animationDelay: `${Math.random() * 0.5}s`, '--x': `${Math.random() * 160 - 80}px`, '--r': `${Math.random() * 900 - 450}deg` })));
  return <div className="confetti" aria-hidden="true">{bits.map((style, i) => <i key={i} style={style} />)}</div>;
}

export function Mute() {
  const [off, setOff] = useState(isMuted());
  return <button className="link" aria-pressed={off} onClick={() => { setMuted(!off); setOff(!off); }}>{off ? 'Sound off' : 'Sound on'}</button>;
}

// Counts towards a number instead of jumping, so a change is something you see happen.
export function useCount(to) {
  const [n, setN] = useState(to);
  const from = useRef(to);
  useEffect(() => {
    if (from.current === to) return undefined;
    const a = from.current; const t0 = Date.now();
    const t = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / 600);
      from.current = Math.round(a + (to - a) * k);
      setN(from.current);
      if (k === 1) clearInterval(t);
    }, 30);
    return () => clearInterval(t);
  }, [to]);
  return n;
}
