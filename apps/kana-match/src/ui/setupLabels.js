import { rowsFor } from '../game/deck.js';
import { ROWS } from '../kana/index.js';
import { parseSetupKey } from '../scores/points.js';

export const MODE_LABELS = {
  'hira-romaji': 'Hiragana ↔ Romaji',
  'kata-romaji': 'Katakana ↔ Romaji',
  'hira-kata': 'Hiragana ↔ Katakana',
};

const MAX_NAMED_ROWS = 5;
const ORDER_NAMES = { rows: 'shuffled rows', all: 'whole board', chart: 'chart order' };

function describeRows(mode, rows) {
  if (rows.length === rowsFor(mode, ROWS).length) return 'whole chart';
  if (rows.length > MAX_NAMED_ROWS) return `${rows.length} rows`;
  return `${rows.join(', ')} ${rows.length === 1 ? 'row' : 'rows'}`;
}

export function describeSetup(setupKey) {
  const { mode, rows, order } = parseSetupKey(setupKey);
  return [MODE_LABELS[mode], describeRows(mode, rows), ORDER_NAMES[order]].join(' · ');
}
