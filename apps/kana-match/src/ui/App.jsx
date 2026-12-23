import { useMemo, useState } from 'react';
import Setup, { DEFAULT_CONFIG } from './Setup.jsx';
import Game from './Game.jsx';
import { seededRandom } from '../game/random.js';
import { recordScore, setupKey } from '../scores/scores.js';
import { createLocalScoreStore } from '../scores/localScoreStore.js';

const localScores = createLocalScoreStore();

export function seedFromSearch(search) {
  const n = Number.parseInt(new URLSearchParams(search).get('seed'), 10);
  return Number.isFinite(n) ? n : null;
}

export default function App({ seed = null, scoreStore = localScores }) {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [playing, setPlaying] = useState(false);
  const random = useMemo(() => (seed === null ? Math.random : seededRandom(seed)), [seed]);

  return (
    <main className="app">
      {playing ? (
        <Game
          config={config}
          random={random}
          onExit={() => setPlaying(false)}
          onWin={(result) => recordScore(scoreStore, config, { ...result, date: new Date().toISOString() })}
        />
      ) : (
        <Setup
          initial={config}
          scoresFor={(c) => scoreStore.load(setupKey(c))}
          onStart={(c) => { setConfig(c); setPlaying(true); }}
        />
      )}
    </main>
  );
}
