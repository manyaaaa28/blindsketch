// Tiny synthesised sounds, so there are no files to load. They only ever follow a click.
const KEY = 'blind-sketch-muted';
let ctx;
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch { /* storage can be blocked inside Jira's frame */ }
const TUNES = {
  pop: [[420, 680, 0, 0.07]], drop: [[380, 90, 0, 0.32]], flip: [[190, 330, 0, 0.09], [330, 250, 0.08, 0.07]],
  tick: [[720, 720, 0, 0.05]], keep: [[520, 520, 0, 0.08], [780, 780, 0.08, 0.12]], boo: [[330, 300, 0, 0.18], [240, 170, 0.18, 0.4]],
  win: [[523, 523, 0, 0.12], [659, 659, 0.1, 0.12], [784, 784, 0.2, 0.12], [1047, 1047, 0.3, 0.35]],
};
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* fine */ } }
export function play(name) {
  if (muted) return;
  try {
    ctx ||= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    for (const [from, to, at, len] of TUNES[name]) {
      const o = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime + at;
      o.type = 'triangle';
      o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
    }
  } catch { /* sound is a bonus, never a blocker */ }
}
