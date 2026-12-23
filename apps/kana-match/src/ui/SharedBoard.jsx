import { useEffect, useState } from 'react';
import { addScore } from '../scores/scores.js';
import { pointsFor } from '../scores/points.js';
import { createNameStore } from '../scores/nameStore.js';
import { SHARED_MAX } from '../scores/restSharedScores.js';
import HighScores from './HighScores.jsx';

const names = createNameStore();

// Everyone's top 10. Pass `result` ({ setupKey, moves, seconds }) after a win to offer name entry when it makes the board.
export default function SharedBoard({ api, result = null }) {
  const [loaded, setLoaded] = useState(null); // { list } or { failed }
  const [savedId, setSavedId] = useState(null);
  const [name, setName] = useState(names.load);
  const [status, setStatus] = useState('idle'); // idle | saving | failed

  useEffect(() => {
    let current = true;
    const show = (outcome) => { if (current) setLoaded(outcome); };
    api.list().then((list) => show({ list }), () => show({ failed: true }));
    return () => { current = false; };
  }, [api, savedId]);

  if (loaded === null) return null;
  if (loaded.failed) return <p className="scores__note">Can't load everyone's scores right now.</p>;

  const { list } = loaded;
  const makesBoard = () => addScore(list, { points: pointsFor(result) }, SHARED_MAX).rank !== null;
  const canEnter = result !== null && savedId === null && makesBoard();
  if (list.length === 0 && !canEnter) return null;
  const cleanName = name.trim();

  const save = async (event) => {
    event.preventDefault();
    setStatus('saving');
    try {
      const { setupKey, moves, seconds } = result;
      const { id } = await api.submit(setupKey, { name: cleanName, moves, seconds });
      names.save(cleanName);
      setSavedId(id);
    } catch {
      setStatus('failed');
    }
  };

  return (
    <div className="shared">
      {canEnter && (
        <form className="name-entry" onSubmit={save}>
          <label htmlFor="player-name">Top {SHARED_MAX}! Your name:</label>
          <input id="player-name" value={name} maxLength={10} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
          <button className="btn" disabled={cleanName === '' || status === 'saving'}>Save</button>
          {status === 'failed' && <p role="alert">Couldn't save. Try again.</p>}
        </form>
      )}
      <HighScores title="Everyone's top 10" list={list} rank={list.findIndex((s) => s.id === savedId) + 1} />
    </div>
  );
}
