import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { getContext } from './backend.js';
import Home from './Home.jsx';
import Round from './Round.jsx';
import './style.css';

function App() {
  const [ctx, setCtx] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { getContext().then(setCtx, () => setFailed(true)); }, []);
  if (failed) return <p className="note bad" role="alert">Blind Sketch could not load. Refresh the page to try again.</p>;
  if (!ctx) return <p className="note">Loading Blind Sketch…</p>;
  return ctx.extension?.issue ? <Round inPanel /> : <Home />;
}
createRoot(document.getElementById('root')).render(<App />);
