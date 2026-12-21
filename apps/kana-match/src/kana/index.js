// Kana provider interface: getKana({ rows }) -> [{ row, hiragana, katakana, romaji }]
// Swap the data source here without touching callers.
import { KANA_TABLE } from './data.js';

const ALL = KANA_TABLE.map(([row, hiragana, katakana, romaji]) => ({ row, hiragana, katakana, romaji }));

export const ROWS = [...new Set(ALL.map((k) => k.row))];

export function getKana({ rows } = {}) {
  return rows ? ALL.filter((k) => rows.includes(k.row)) : [...ALL];
}
