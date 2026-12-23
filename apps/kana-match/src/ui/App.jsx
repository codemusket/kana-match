import { useMemo, useState } from 'react';
import Setup, { DEFAULT_CONFIG } from './Setup.jsx';
import Game from './Game.jsx';
import Splash from './Splash.jsx';
import { seededRandom } from '../game/random.js';
import { bestGames, recordScore } from '../scores/scores.js';
import { createLocalScoreStore } from '../scores/localScoreStore.js';
import { createLocalGameLog } from '../memory/localGameLog.js';
import { logGame, progressFor } from '../memory/progress.js';
import { sharedScoresFromEnv } from '../scores/restSharedScores.js';

const localScores = createLocalScoreStore();
const localGames = createLocalGameLog();
const publicBoard = sharedScoresFromEnv(import.meta.env);

export function seedFromSearch(search) {
  const n = Number.parseInt(new URLSearchParams(search).get('seed'), 10);
  return Number.isFinite(n) ? n : null;
}

export default function App({ seed = null, scoreStore = localScores, gameLog = localGames, sharedScores = publicBoard }) {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [splash, setSplash] = useState(true);
  const [playing, setPlaying] = useState(false);
  const random = useMemo(() => (seed === null ? Math.random : seededRandom(seed)), [seed]);

  if (splash) {
    return <main className="app"><Splash sharedScores={sharedScores} onPlay={() => setSplash(false)} /></main>;
  }

  return (
    <main className="app">
      {playing ? (
        <Game
          config={config}
          random={random}
          sharedScores={sharedScores}
          onExit={() => setPlaying(false)}
          onWin={(result) => {
            const finished = { ...result, date: new Date().toISOString() };
            return {
              ...recordScore(scoreStore, config, finished),
              progress: progressFor(logGame(gameLog, config, finished), config),
            };
          }}
        />
      ) : (
        <Setup
          initial={config}
          sharedScores={sharedScores}
          best={bestGames(scoreStore)}
          games={gameLog.load()}
          onStart={(c) => { setConfig(c); setPlaying(true); }}
        />
      )}
    </main>
  );
}
