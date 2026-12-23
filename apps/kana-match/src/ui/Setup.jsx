import { useState } from 'react';
import { ROWS, SECTIONS, VOWELS } from '../kana/index.js';
import { chartFor, rowsFor } from '../game/deck.js';
import { parFor } from '../game/par.js';
import HighScores from './HighScores.jsx';
import Memory from './Memory.jsx';
import SharedBoard from './SharedBoard.jsx';
import { progressFor } from '../memory/progress.js';
import { setupKey } from '../scores/scores.js';
import { maxPoints, PER_MISS, PER_PAIR, PER_SECOND } from '../scores/points.js';
import { MODE_LABELS } from './setupLabels.js';
import { formatPoints } from './formatPoints.js';

const ORDER_LABELS = { rows: 'Within each row', all: 'Whole board' };

function RadioChips({ legend, name, labels, value, onChange }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      {Object.entries(labels).map(([option, label]) => (
        <label key={option} className="chip">
          <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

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

export const DEFAULT_CONFIG = { mode: 'hira-romaji', rows: ['a', 'ka'], order: 'rows' };

export default function Setup({ initial = DEFAULT_CONFIG, best = [], games = [], sharedScores = null, onStart }) {
  const [mode, setMode] = useState(initial.mode);
  const [picked, setPicked] = useState(initial.rows);
  const [order, setOrder] = useState(initial.order);
  const rows = rowsFor(mode, picked);
  const config = { mode, rows, order };

  const pick = (group, on) =>
    setPicked((cur) => ROWS.filter((r) => (group.includes(r) ? on : cur.includes(r))));

  return (
    <section className="setup">
      <h1 className="title">かなあわせ <span>Kana Match</span></h1>
      <RadioChips legend="Match" name="mode" labels={MODE_LABELS} value={mode} onChange={setMode} />
      <RadioChips legend="Shuffle" name="order" labels={ORDER_LABELS} value={order} onChange={setOrder} />
      <div className="quick">
        <AllToggle name="All rows" group={rowsFor(mode, ROWS)} rows={rows} onPick={pick}>All rows</AllToggle>
      </div>
      <div className="charts">
        {SECTIONS.filter((s) => rowsFor(mode, s.rows).length > 0).map((s) => (
          <ChartSection key={s.title} title={s.title} lines={chartFor(mode, s.rows)} rows={rows} onPick={pick} />
        ))}
      </div>
      <div className="points">
        <p>{PER_PAIR.rows} points a pair, {PER_PAIR.all} on the whole board. A miss costs {PER_MISS}, a second costs {PER_SECOND}.</p>
        {rows.length > 0 && <p className="points__max">{`Worth up to ${formatPoints(maxPoints(setupKey(config)))} · Par ${parFor(config)} moves`}</p>}
      </div>
      <div className="start">
        <button className="btn btn--primary" disabled={rows.length === 0} onClick={() => onStart(config)}>
          Start はじめ
        </button>
      </div>
      <div className="boards">
        <Memory progress={progressFor(games, config)} />
        {sharedScores && <SharedBoard api={sharedScores} />}
        <HighScores list={best} />
      </div>
    </section>
  );
}
