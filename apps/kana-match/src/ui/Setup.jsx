import { useState } from 'react';
import { ROWS, SECTIONS, VOWELS } from '../kana/index.js';
import { chartFor, rowsFor } from '../game/deck.js';
import HighScores from './HighScores.jsx';
import SharedBoard from './SharedBoard.jsx';
import { setupKey } from '../scores/scores.js';

const MODE_LABELS = {
  'hira-romaji': 'Hiragana ↔ Romaji',
  'kata-romaji': 'Katakana ↔ Romaji',
  'hira-kata': 'Hiragana ↔ Katakana',
};

// One table of the chart. A row can span two lines (wa and n), which then share one checkbox.
function ChartSection({ title, lines, rows, onToggle }) {
  return (
    <fieldset className="chart">
      <legend>{title}</legend>
      <div className="chart__line chart__head" aria-hidden="true">
        {VOWELS.map((v, i) => <span key={v} style={{ gridColumn: i + 3 }}>{v}</span>)}
      </div>
      {Object.entries(Object.groupBy(lines, (l) => l.row)).map(([row, rowLines]) => (
        <label key={row} className="chart__row">
          <input type="checkbox" aria-label={`${row} row`} checked={rows.includes(row)} onChange={() => onToggle(row)} />
          {rowLines.map(({ label, cells }) => (
            <span key={label} className="chart__line">
              <span className="chart__consonant">{label}</span>
              {cells.map((c) => (
                <span key={c.id} className="chart__cell" style={{ gridColumn: c.col + 3 }}>
                  <span className="chart__kana" lang="ja">{c.face}</span>
                  <span className="chart__match">{c.match}</span>
                </span>
              ))}
            </span>
          ))}
        </label>
      ))}
    </fieldset>
  );
}

export const DEFAULT_CONFIG = { mode: 'hira-romaji', rows: ['a', 'ka'] };

export default function Setup({ initial = DEFAULT_CONFIG, scoresFor = () => [], sharedScores = null, onStart }) {
  const [mode, setMode] = useState(initial.mode);
  const [picked, setPicked] = useState(initial.rows);
  const rows = rowsFor(mode, picked);

  const toggleRow = (row) =>
    setPicked((cur) => (cur.includes(row) ? cur.filter((r) => r !== row) : ROWS.filter((r) => r === row || cur.includes(r))));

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
      <div className="charts">
        {SECTIONS.filter((s) => rowsFor(mode, s.rows).length > 0).map((s) => (
          <ChartSection key={s.title} title={s.title} lines={chartFor(mode, s.rows)} rows={rows} onToggle={toggleRow} />
        ))}
      </div>
      <div className="start">
        <button className="btn btn--primary" disabled={rows.length === 0} onClick={() => onStart({ mode, rows })}>
          Start はじめ
        </button>
      </div>
      <div className="boards">
        {sharedScores && rows.length > 0 && <SharedBoard api={sharedScores} setupKey={setupKey({ mode, rows })} />}
        <HighScores list={scoresFor({ mode, rows })} />
      </div>
    </section>
  );
}
