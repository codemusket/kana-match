// Picks and labels what the splash screen rolls. Takes games already ranked, as SharedScores.listAll() returns them.
import { rowsFor } from '../game/deck.js';
import { ROWS } from '../kana/index.js';
import { MODE_LABELS } from './Setup.jsx';

const PER_SETUP = 3;
const MAX_SETUPS = 10;
const MAX_NAMED_ROWS = 5;
const ORDER_NAMES = { rows: 'shuffled rows', all: 'full shuffle', chart: 'chart order' };

export const topBySetup = (ranked) =>
  Object.entries(Object.groupBy(ranked, (s) => s.setupKey))
    .sort(([, a], [, b]) => b.length - a.length)
    .slice(0, MAX_SETUPS)
    .map(([setupKey, games]) => ({ setupKey, games: games.slice(0, PER_SETUP) }));

export function describeSetup(setupKey) {
  const [mode, list, order = 'chart'] = setupKey.split(':');
  const rows = list.split(',');
  const describeRows = () => {
    if (rows.length === rowsFor(mode, ROWS).length) return 'Whole chart';
    if (rows.length > MAX_NAMED_ROWS) return `${rows.length} rows`;
    return `${rows.join(', ')} ${rows.length === 1 ? 'row' : 'rows'}`;
  };
  return { mode: MODE_LABELS[mode], rows: describeRows(), order: ORDER_NAMES[order] };
}
