import { useState } from 'react';
import Sketch from './Sketch.jsx';
import Ghost from './Ghost.jsx';
import { play } from './sound.js';
import { W, placeBlock } from '../../../src/core/blocks.js';

const COLOURS = ['#1868db', '#c25100', '#1f845a', '#ae4787', '#227d9b', '#7f5f01'];
export const tint = (i) => ({ '--tint': COLOURS[i % COLOURS.length] });
export const bare = (name) => name.replace(/ \((sample|client)\)$/, '');
export const roleOf = (e) => (e.sample ? 'Sample' : e.guest ? 'Client' : '');

// The same colour follows a person through the wireframes, the matrix and the answers.
export function Avatar({ name, i }) {
  const w = bare(name).split(/\s+/);
  return <span className="avatar" style={tint(i)} title={bare(name)} aria-hidden="true">{(w[0][0] + (w.length > 1 ? w.at(-1)[0] : '')).toUpperCase()}</span>;
}

const put = (...list) => ({ blocks: list.map(([t, x, y, says], i) => ({ ...placeBlock(t, x, y, `e${i}`), ...(says && { says }) })), strokes: [] });
const VIEWS = [
  ['Client', put(['title', 24, 22], ['image', 24, 70], ['price', 180, 70], ['list', 24, 186])],
  ['Developer', put(['title', 24, 22], ['login', 24, 70], ['calendar', 212, 70], ['list', 24, 190])],
  ['The spec', put(['title', 24, 22], ['list', 24, 70], ['price', 260, 70], ['login', 24, 200, 'no'], ['map', 206, 200])],
];

// A screen lying face down. With `onFlip` it is the thing to click.
export function Back({ height, onFlip, children = '?', label }) {
  const style = { aspectRatio: `${W} / ${height}` };
  return onFlip ? <button className="back" style={style} onClick={onFlip} aria-label={label}>{children}</button> : <div className="back" style={style} aria-hidden="true">{children}</div>;
}

// Three people nod at the same ticket. Flip their cards to see what they really meant.
export function Hero({ children }) {
  const [up, setUp] = useState([]);
  const flip = (i) => { play(i === 2 ? 'boo' : 'flip'); setUp([...up, i]); };
  const met = up.includes(2);
  return (
    <section className="hero">
      <div className="hero-text">
        <h1>Everyone said yes. Did they mean the same thing?</h1>
        <p>Draw the ticket in secret. Flip the cards. Find out.</p>
        {children}
      </div>
      <div className="hero-art">
        <div className="ask-line"><p>“A website for my salon”</p><Ghost size={64} mood={met ? 'smug' : up.length === 2 ? 'shocked' : 'idle'} say={met ? 'I said no login.' : up.length === 2 ? 'Oh no. Flip mine.' : up.length ? 'Interesting…' : 'They all said yes. Flip a card.'} /></div>
        <div>
          {VIEWS.map(([who, sketch], i) => (
            <figure key={who} className={i === 2 ? 'screen spec' : 'screen'} style={i < 2 ? tint(i) : undefined}>
              <figcaption>{i < 2 ? <Avatar name={who} i={i} /> : <span className="avatar" aria-hidden="true">§</span>}{who}</figcaption>
              {up.includes(i) ? <div className="flip"><Sketch height={400} sketch={sketch} label={`What ${who} pictured`} /></div>
                : <Back height={400} onFlip={() => flip(i)} label={`Flip the card for ${who}`}>{i < 2 ? '“Yes!”' : '?'}</Back>}
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
