import { W, H, blockOf } from '../../../src/core/blocks.js';

// Each piece is a small, clean interface element. `a` is the owner's colour, `s` a soft tint of it, `g` grey, `c` a white card.
const Bar = ({ x = 0, y, w, h = 8, k = 'g' }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} className={k} />;
const Round = ({ children }) => <><circle cx="22" cy="22" r="22" className="s" />{children}</>;
const ART = {
  title: (w, h) => <text x="0" y={h - 6} fontSize="25" fontWeight="700" className="t">Heading</text>,
  text: (w) => <><Bar y={3} w={w} /><Bar y={18} w={w - 18} /><Bar y={33} w={w * 0.6} /></>,
  image: (w, h) => <><rect width={w} height={h} rx="8" className="s" /><circle cx={w * 0.74} cy={h * 0.28} r="10" className="a" opacity=".45" /><path d={`M0 ${h - 14}l${w * 0.32}-${h * 0.4} ${w * 0.24} ${h * 0.28} ${w * 0.16}-${h * 0.16} ${w * 0.28} ${h * 0.28}V${h - 8}a8 8 0 01-8 8H8a8 8 0 01-8-8z`} className="a" opacity=".75" /></>,
  button: (w, h) => <><rect width={w} height={h} rx="8" className="a" /><text x={w / 2} y={h / 2 + 5} textAnchor="middle" fontSize="15" fontWeight="600" className="w">Button</text></>,
  heart: () => <Round><path d="M22 33C12 26 10 20 11 17c2-6 9-5 11 0 2-5 9-6 11 0 1 3-1 9-11 16z" className="a" /></Round>,
  list: (w) => <>{[0, 36, 72].map((y) => <g key={y}><rect y={y} width={w} height="31" rx="6" className="c" /><rect x="6" y={y + 6} width="19" height="19" rx="4" className="s" /><Bar x={34} y={y + 8} w={84} h={6} k="d" /><Bar x={34} y={y + 18} w={56} h={5} /><Bar x={w - 42} y={y + 12} w={32} h={7} k="a" /></g>)}</>,
  search: (w, h) => <><rect width={w} height={h} rx="8" className="c" /><circle cx="19" cy="17" r="6.5" className="l" /><path d="M24 22l5 5" className="l" /><text x="38" y="23" fontSize="14" className="m">Search</text></>,
  input: (w, h) => <><rect width={w} height={h} rx="6" className="c" /><path d="M12 11v16" className="l" /><text x="19" y="24" fontSize="14" className="m">Type here</text></>,
  login: (w, h) => <><rect width={w} height={h} rx="8" className="c" /><text x="12" y="20" fontSize="13" fontWeight="700" className="t">Log in</text><rect x="12" y="28" width={w - 24} height="17" rx="4" className="g" /><rect x="12" y="50" width={w - 24} height="17" rx="4" className="g" /><rect x="12" y="73" width={w - 24} height="18" rx="4" className="a" /></>,
  share: () => <Round><path d="M16 22l12-7M16 22l12 7" className="l" /><circle cx="15" cy="22" r="4.5" className="a" /><circle cx="29" cy="14" r="4.5" className="a" /><circle cx="29" cy="30" r="4.5" className="a" /></Round>,
  cart: () => <Round><path d="M10 13h4l4 13h11l3-9H16" className="l" /><circle cx="20" cy="31" r="2.6" className="a" /><circle cx="28" cy="31" r="2.6" className="a" /></Round>,
  price: (w, h) => <><rect width={w} height={h} rx={h / 2} className="s" /><circle cx="15" cy={h / 2} r="4" className="a" /><text x={w / 2 + 9} y="22" textAnchor="middle" fontSize="15" fontWeight="700" className="ta">Price</text></>,
  notify: () => <Round><path d="M13 28c3-3 3-6 3-10a6 6 0 0112 0c0 4 0 7 3 10zM19 31a3 3 0 006 0z" className="a" /><circle cx="33" cy="10" r="6" className="r" /></Round>,
  filter: (w, h) => <>{[0, 1, 2].map((i) => <g key={i}><rect x={i * (w / 3)} width={w / 3 - 8} height={h} rx={h / 2} className={i ? 'c' : 'a'} /><Bar x={i * (w / 3) + 16} y={h / 2 - 3.5} w={27} h={7} k={i ? 'g' : 'w'} /></g>)}</>,
  chat: (w, h) => <><path d={`M10 0H${w - 10}a10 10 0 0110 10v${h - 34}a10 10 0 01-10 10H34L20 ${h}V${h - 14}H10a10 10 0 01-10-10V10A10 10 0 0110 0z`} className="s" /><Bar x={16} y={16} w={w - 36} k="a" /><Bar x={16} y={32} w={w - 70} k="a" /></>,
  chart: (w, h) => <><rect width={w} height={h} rx="8" className="c" />{[34, 52, 42, 68, 58, 80].map((b, i) => <rect key={i} x={14 + i * 26} y={h - 10 - b} width="18" height={b} rx="4" className={i === 5 ? 'a' : 'a2'} />)}</>,
  calendar: (w, h) => <><rect width={w} height={h} rx="8" className="c" /><path d={`M0 24V8a8 8 0 018-8H${w - 8}a8 8 0 018 8v16z`} className="a" />{[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => <rect key={`${r}${c}`} x={11 + c * 21} y={33 + r * 20} width="14" height="13" rx="3" className={r === 1 && c === 2 ? 'a' : 'g'} />))}</>,
  map: (w, h) => <><rect width={w} height={h} rx="8" className="s" /><path d={`M0 ${h * 0.7}L${w * 0.45} ${h * 0.45} ${w} ${h * 0.8}M${w * 0.3} 0L${w * 0.45} ${h * 0.45} ${w * 0.38} ${h}`} className="road" /><path d={`M${w * 0.66} 60c-17-20-17-38 0-38s17 18 0 38z`} className="a" /><circle cx={w * 0.66} cy="36" r="5" className="w" /></>,
};

const toPath = (s) => s.reduce((d, n, i) => d + (i % 2 ? `${n}` : `${i ? 'L' : 'M'}${n} `), '');

export function Piece({ type }) {
  const d = blockOf(type);
  return <g className="ui">{ART[type](d.w, d.h)}</g>;
}

export function PieceIcon({ type }) {
  const d = blockOf(type);
  return <svg viewBox={`-3 -3 ${d.w + 6} ${d.h + 6}`} className="piece-icon" aria-hidden="true"><Piece type={type} /></svg>;
}

// How much of the page is used, so screens shown together can all drop the same empty space at the bottom.
export const depth = (sketches) => Math.min(H, Math.max(260, ...sketches.flatMap((s) => [
  ...s.blocks.filter((b) => !b.gone).map((b) => b.y + blockOf(b.type).h + 22), ...s.strokes.flatMap((p) => p.filter((_, i) => i % 2).map((y) => y + 14)),
])));

export default function Sketch({ height = H, sketch, selected, focusType, svgRef, children, label = 'Sketch', onPick, ...rest }) {
  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${height}`} className="sketch" role={onPick ? 'group' : 'img'} aria-label={label} {...rest}>
      {sketch.blocks.map((b) => {
        const d = blockOf(b.type);
        const cls = focusType && focusType !== b.type ? 'piece dim' : 'piece';
        return (
          <g key={b.id} transform={`translate(${b.x} ${b.y})`} className={[cls, b.says && `says-${b.says}`, b.usual && 'usual', b.gone && 'gone', b.joined && 'joined'].filter(Boolean).join(' ')} data-block={b.id}
            {...(onPick && { role: 'button', tabIndex: 0, 'aria-label': `${d.label}: show evidence`, onClick: () => onPick(b.type), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(b.type); } } })}>
            <rect className={selected === b.id ? 'hit on' : 'hit'} x="-5" y="-5" width={d.w + 10} height={d.h + 10} rx="8" />
            <Piece type={b.type} />
            {b.says === 'no' && <path className="strike" d={`M-4 -4L${d.w + 4} ${d.h + 4}M${d.w + 4} -4L-4 ${d.h + 4}`} />}
            {b.says === 'unclear' && <text className="ask" x={d.w + 4} y="14">?</text>}
          </g>
        );
      })}
      {sketch.strokes.map((s, i) => <path key={i} d={toPath(s)} className={focusType ? 'pen dim' : 'pen'} />)}
      {children}
    </svg>
  );
}
