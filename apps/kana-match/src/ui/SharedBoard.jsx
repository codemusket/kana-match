import { useEffect, useState } from 'react';
import { addScore } from '../scores/scores.js';
import { createNameStore } from '../scores/nameStore.js';
import { SHARED_MAX } from '../scores/restSharedScores.js';
import HighScores from './HighScores.jsx';

const names = createNameStore();

// Everyone's top 10 for one setup. Pass `result` after a win to offer name entry when it makes the board.
export default function SharedBoard({ api, setupKey, result = null }) {
  const [loaded, setLoaded] = useState(null); // { setupKey, list } or { setupKey, failed }
  const [savedId, setSavedId] = useState(null);
  const [name, setName] = useState(names.load);
  const [status, setStatus] = useState('idle'); // idle | saving | failed

  useEffect(() => {
    let current = true;
    const show = (outcome) => { if (current) setLoaded({ setupKey, ...outcome }); };
    api.list(setupKey).then((list) => show({ list }), () => show({ failed: true }));
    return () => { current = false; };
  }, [api, setupKey, savedId]);

  if (loaded?.setupKey !== setupKey) return null;
  if (loaded.failed) return <p className="scores__note">Can't load everyone's scores right now.</p>;

  const { list } = loaded;
  const canEnter = result !== null && savedId === null && addScore(list, result, SHARED_MAX).rank !== null;
  if (list.length === 0 && !canEnter) return null;
  const cleanName = name.trim();

  const save = async (event) => {
    event.preventDefault();
    setStatus('saving');
    try {
      const { id } = await api.submit(setupKey, { name: cleanName, ...result });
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
