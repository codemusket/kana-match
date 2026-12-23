// Kana provider interface: getKana({ rows, kinds }) -> [{ id, row, line, col, hiragana, katakana, romaji }]
// `line` is the consonant label and `col` the vowel column (0-4) in the chart. `hiragana` is null for
// katakana-only sounds. Swap the data source here without touching callers.
import { CHART } from './data.js';

export const VOWELS = ['a', 'i', 'u', 'e', 'o'];

const cells = (text) => text.split(' ').map((c) => (c === '_' ? null : c));

const parseLine = ([row, line, ...columns]) => {
  const [readings, hiragana, katakana] = columns.map(cells);
  return readings.flatMap((reading, col) => {
    if (reading === null) return [];
    const [romaji, id = romaji] = reading.split('=');
    return [{ id, row, line, col, hiragana: hiragana[col], katakana: katakana[col], romaji }];
  });
};

const ALL = CHART.flatMap((section) => section.lines.flatMap(parseLine));

export const SECTIONS = CHART.map(({ title, lines }) => ({ title, rows: [...new Set(lines.map(([row]) => row))] }));
export const ROWS = SECTIONS.flatMap((s) => s.rows);

// `kinds` keeps only sounds that can be written in all of them.
export function getKana({ rows = ROWS, kinds = [] } = {}) {
  return ALL.filter((k) => rows.includes(k.row) && kinds.every((kind) => k[kind] !== null));
}

// Splits anything with a row and line (kana, cards) into chart lines, in order: [{ row, label, items }].
export function chartLines(items) {
  return Object.values(Object.groupBy(items, (k) => `${k.row}/${k.line}`))
    .map((line) => ({ row: line[0].row, label: line[0].line, items: line }));
}
