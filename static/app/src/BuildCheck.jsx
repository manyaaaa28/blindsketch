import { useState } from 'react';
import Sketch from './Sketch.jsx';

// Shrinks the screenshot in the browser so it fits in app storage.
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  let side = 1100;
  for (let q = 0.8; ; q -= 0.12) {
    const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', q);
    if (url.length <= 210000) return url;
    if (q < 0.4) { q = 0.8; side *= 0.7; }
  }
}

export default function BuildCheck({ s, act, busy }) {
  const [image, setImage] = useState(s.build?.image || null);
  const [marks, setMarks] = useState(s.build?.marks || {});
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const testable = s.criteria.filter((c) => !c.open);
  const checked = testable.filter((c) => typeof marks[c.type] === 'boolean');
  const wrong = checked.filter((c) => !marks[c.type]).length;
  async function pick(e) {
    const f = e.target.files[0];
    if (!f) return;
    setError('');
    try { setImage(await shrink(f)); setSaved(false); } catch { setError('That file is not a picture we can open. Try a PNG or JPEG.'); }
  }
  return (
    <section className="check">
      <figure className="screen agreed"><figcaption>Agreed</figcaption><Sketch sketch={s.agreed} label="The agreed wireframe" /></figure>
      <figure className="screen"><figcaption><span className="grow">The real thing</span>{image && <label className="link">Change<input type="file" accept="image/*" onChange={pick} /></label>}</figcaption>
        {image ? <img src={image} alt="The design or build to check" /> : (
          <label className="drop"><input type="file" accept="image/*" onChange={pick} /><strong>Add a picture</strong><span>The finished design or build</span></label>
        )}
      </figure>
      <div className="grow">
        <h3>What you agreed</h3>
        <ul className="criteria">
          {s.criteria.map((c) => (
            <li key={c.type}><span className="grow">{c.open && <><span className="lozenge warning">Still to ask</span> </>}{c.text}</span>
              {image && !c.open && <span className="seg" role="group" aria-label={c.text}>
                <button aria-pressed={marks[c.type] === true} onClick={() => { setMarks((m) => ({ ...m, [c.type]: true })); setSaved(false); }}>Matches</button>
                <button aria-pressed={marks[c.type] === false} onClick={() => { setMarks((m) => ({ ...m, [c.type]: false })); setSaved(false); }}>Doesn’t</button>
              </span>}
            </li>
          ))}
        </ul>
        {error && <p className="note bad" role="alert">{error}</p>}
        {image && s.canAct && <div className="actions">
          <button className="primary" disabled={!!busy} onClick={async () => setSaved(await act('saveBuild', { image, marks }))}>{busy === 'saveBuild' ? 'Saving…' : 'Save this check'}</button>
          <span className="muted" role="status">{saved ? 'Saved.' : checked.length ? `${checked.length} of ${testable.length} checked, ${wrong} don’t match` : 'Does the picture match each line?'}</span>
        </div>}
      </div>
    </section>
  );
}
