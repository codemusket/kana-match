import { useEffect, useState } from 'react';
import { formatPoints } from './formatPoints.js';
import { describeSetup } from './setupLabels.js';

const ROLL_MAX = 30;
const SECONDS_PER_GAME = 3; // sets the pace: longer lists take longer

function TopScores({ games, ...props }) {
  return (
    <ol className="roll__copy" {...props}>
      {games.map((s) => (
        <li key={s.id}>
          <span className="roll__name">{s.name}</span>{' '}
          <span className="roll__points">{formatPoints(s.points)}</span>{' '}
          <span className="roll__setup">{describeSetup(s.setupKey)}</span>
        </li>
      ))}
    </ol>
  );
}

// Arcade-style opening screen: everyone's top scores roll by until Play is pressed.
export default function Splash({ sharedScores = null, onPlay }) {
  const [games, setGames] = useState(null); // null while loading
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    sharedScores?.list(ROLL_MAX).then(setGames, () => setFailed(true));
  }, [sharedScores]);

  return (
    <section className="splash">
      <h1 className="title">かなあわせ <span>Kana Match</span></h1>
      {sharedScores && (
        <section className="top" aria-labelledby="top-title">
          <h2 id="top-title">Top scores</h2>
          <div className="roll">
            {failed && <p>Can't load the top scores right now.</p>}
            {games?.length === 0 && <p>No scores yet. Set the first one!</p>}
            {games?.length > 0 && (
              <div className="roll__track" style={{ animationDuration: `${games.length * SECONDS_PER_GAME}s` }}>
                <TopScores games={games} />
                <TopScores games={games} aria-hidden="true" />
              </div>
            )}
          </div>
        </section>
      )}
      <button className="btn btn--primary splash__play" onClick={onPlay}>Play あそぶ</button>
    </section>
  );
}
