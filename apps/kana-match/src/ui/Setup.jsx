import { useState } from 'react';
import { ROWS, getKana } from '../kana/index.js';
import HighScores from './HighScores.jsx';
import SharedBoard from './SharedBoard.jsx';
import { setupKey } from '../scores/scores.js';

const MODE_LABELS = {
  'hira-romaji': 'Hiragana ↔ Romaji',
  'kata-romaji': 'Katakana ↔ Romaji',
  'hira-kata': 'Hiragana ↔ Katakana',
};

export const DEFAULT_CONFIG = { mode: 'hira-romaji', rows: ['a', 'ka'] };

export default function Setup({ initial = DEFAULT_CONFIG, scoresFor = () => [], sharedScores = null, onStart }) {
  const [mode, setMode] = useState(initial.mode);
  const [rows, setRows] = useState(initial.rows);

  const toggleRow = (row) =>
    setRows((cur) => (cur.includes(row) ? cur.filter((r) => r !== row) : ROWS.filter((r) => r === row || cur.includes(r))));

  return (
    <section className="setup">
      <h1 className="title">かなあわせ <span>Kana Match</span></h1>
      <fieldset>
        <legend>Match</legend>
        {Object.entries(MODE_LABELS).map(([value, label]) => (
          <label key={value} className="chip">
            <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} />
            {label}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Rows</legend>
        {ROWS.map((row) => (
          <label key={row} className="chip">
            <input type="checkbox" checked={rows.includes(row)} onChange={() => toggleRow(row)} />
            {row} row <span className="chip__kana">{getKana({ rows: [row] }).map((k) => k.hiragana).join('')}</span>
          </label>
        ))}
      </fieldset>
      <button className="btn btn--primary" disabled={rows.length === 0} onClick={() => onStart({ mode, rows })}>
        Start はじめ
      </button>
      <div className="boards">
        {sharedScores && rows.length > 0 && <SharedBoard api={sharedScores} setupKey={setupKey({ mode, rows })} />}
        <HighScores list={scoresFor({ mode, rows })} />
      </div>
    </section>
  );
}
