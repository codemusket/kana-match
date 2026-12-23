import { useState } from 'react';
import { ROWS, SECTIONS, VOWELS } from '../kana/index.js';
import { chartFor, rowsFor } from '../game/deck.js';
import HighScores from './HighScores.jsx';
import SharedBoard from './SharedBoard.jsx';
import { setupKey } from '../scores/scores.js';

export const MODE_LABELS = {
  'hira-romaji': 'Hiragana ↔ Romaji',
  'kata-romaji': 'Katakana ↔ Romaji',
  'hira-kata': 'Hiragana ↔ Katakana',
};

// Checks or clears a group of rows at once; half-checked while only some are picked.
function AllToggle({ name, group, rows, onPick, children = 'All' }) {
  const count = group.filter((r) => rows.includes(r)).length;
  const all = count === group.length;
  return (
    <label className="chip chip--all">
      <input
        type="checkbox"
        aria-label={name}
        checked={all}
        ref={(el) => { if (el) el.indeterminate = count > 0 && !all; }}
        onChange={() => onPick(group, !all)}
      />
      {children}
    </label>
  );
}

// One table of the chart. A row can span two lines (wa and n), which then share one checkbox.
function ChartSection({ title, lines, rows, onPick }) {
  const byRow = Object.groupBy(lines, (l) => l.row);
  return (
    <fieldset className="chart">
      <legend>{title}</legend>
      <AllToggle name={`All ${title}`} group={Object.keys(byRow)} rows={rows} onPick={onPick} />
      <div className="chart__line chart__head" aria-hidden="true">
        {VOWELS.map((v, i) => <span key={v} style={{ gridColumn: i + 3 }}>{v}</span>)}
      </div>
      {Object.entries(byRow).map(([row, rowLines]) => (
        <label key={row} className="chart__row">
          <input type="checkbox" aria-label={`${row} row`} checked={rows.includes(row)} onChange={() => onPick([row], !rows.includes(row))} />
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

  const pick = (group, on) =>
    setPicked((cur) => ROWS.filter((r) => (group.includes(r) ? on : cur.includes(r))));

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
      <div className="quick">
        <AllToggle name="All rows" group={rowsFor(mode, ROWS)} rows={rows} onPick={pick}>All rows</AllToggle>
      </div>
      <div className="charts">
        {SECTIONS.filter((s) => rowsFor(mode, s.rows).length > 0).map((s) => (
          <ChartSection key={s.title} title={s.title} lines={chartFor(mode, s.rows)} rows={rows} onPick={pick} />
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
