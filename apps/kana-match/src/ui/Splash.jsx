import { useEffect, useState } from 'react';
import { formatTime } from './formatTime.js';
import { describeSetup, topBySetup } from './topScores.js';

function TopScores({ groups, ...props }) {
  return (
    <div className="roll__copy" {...props}>
      {groups.map(({ setupKey, games }) => {
        const { mode, rows, order } = describeSetup(setupKey);
        return (
          <div key={setupKey} className="roll__setup">
            <h3>{mode} <span>{rows}, {order}</span></h3>
            <ol>
              {games.map((s) => (
                <li key={s.id}>
                  <span className="roll__name">{s.name}</span>{' '}
                  <span>{s.moves} moves</span>{' '}
                  <span>{formatTime(s.seconds)}</span>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </div>
  );
}

// Arcade-style opening screen: everyone's top scores roll by until Play is pressed.
export default function Splash({ sharedScores = null, onPlay }) {
  const [groups, setGroups] = useState(null); // null while loading
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    sharedScores?.listAll().then((games) => setGroups(topBySetup(games)), () => setFailed(true));
  }, [sharedScores]);

  const lines = groups?.reduce((n, g) => n + g.games.length + 2, 0); // sets the pace: longer lists take longer

  return (
    <section className="splash">
      <h1 className="title">かなあわせ <span>Kana Match</span></h1>
      {sharedScores && (
        <section className="top" aria-labelledby="top-title">
          <h2 id="top-title">Top scores</h2>
          <div className="roll">
            {failed && <p>Can't load the top scores right now.</p>}
            {lines === 0 && <p>No scores yet. Set the first one!</p>}
            {lines > 0 && (
              <div className="roll__track" style={{ animationDuration: `${lines * 1.5}s` }}>
                <TopScores groups={groups} />
                <TopScores groups={groups} aria-hidden="true" />
              </div>
            )}
          </div>
        </section>
      )}
      <button className="btn btn--primary splash__play" onClick={onPlay}>Play あそぶ</button>
    </section>
  );
}
