import { useMemo, useState } from 'react';
import Setup, { DEFAULT_CONFIG } from './Setup.jsx';
import Game from './Game.jsx';
import { seededRandom } from '../game/random.js';

export function seedFromSearch(search) {
  const n = Number.parseInt(new URLSearchParams(search).get('seed'), 10);
  return Number.isFinite(n) ? n : null;
}

export default function App({ seed = null }) {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [playing, setPlaying] = useState(false);
  const random = useMemo(() => (seed === null ? Math.random : seededRandom(seed)), [seed]);

  return (
    <main className="app">
      {playing ? (
        <Game config={config} random={random} onExit={() => setPlaying(false)} />
      ) : (
        <Setup initial={config} onStart={(c) => { setConfig(c); setPlaying(true); }} />
      )}
    </main>
  );
}
