import { chartLines, getKana } from '../kana/index.js';

const MODE_KINDS = {
  'hira-romaji': ['hiragana', 'romaji'],
  'kata-romaji': ['katakana', 'romaji'],
  'hira-kata': ['hiragana', 'katakana'],
};

export const PAIR_MODES = Object.keys(MODE_KINDS);

function shuffle(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const kindsOf = (mode) => {
  const kinds = MODE_KINDS[mode];
  if (!kinds) throw new Error(`Unknown pair mode: ${mode}`);
  return kinds;
};

const kanaFor = (mode, rows) => getKana({ rows, kinds: kindsOf(mode) });

// The given rows that this mode can play, in chart order.
export const rowsFor = (mode, rows) => [...new Set(kanaFor(mode, rows).map((k) => k.row))];

export const countPairs = (mode, rows) => kanaFor(mode, rows).length;

// The chart as this mode plays it: `face` is the kana, `match` what it pairs with.
export function chartFor(mode, rows) {
  const [first, second] = kindsOf(mode);
  return chartLines(kanaFor(mode, rows)).map(({ items, ...line }) => ({
    ...line,
    cells: items.map((k) => ({ id: k.id, col: k.col, face: k[first], match: k[second] })),
  }));
}

// In romaji modes the reading decides the match, so じ and ぢ share a pairId.
const toCard = (k, kind, kinds, label) => ({
  id: `${k.id}-${kind}`,
  pairId: kinds.includes('romaji') ? k.romaji : k.id,
  row: k.row,
  label,
  kind,
  face: k[kind],
  romaji: k.romaji,
});

// `rows`: row by row, each card kind shuffled on its own. `all`: every card anywhere.
export function buildDeck({ mode, rows, order = 'rows', random = Math.random }) {
  const kinds = kindsOf(mode);
  const kana = kanaFor(mode, rows);
  const deck = rowsFor(mode, rows).flatMap((row) => {
    const inRow = kana.filter((k) => k.row === row);
    const label = inRow[0].line || row; // the chart leaves the vowel row blank, which says nothing on a board
    return kinds.flatMap((kind) => shuffle(inRow, random).map((k) => toCard(k, kind, kinds, label)));
  });
  return order === 'all' ? shuffle(deck, random) : deck;
}

// Groups a deck into labelled kana rows, each with one side per card kind, in deck order.
export function deckRows(cards) {
  return Object.values(Object.groupBy(cards, (c) => c.row)).map((inRow) => ({
    row: inRow[0].row,
    label: inRow[0].label,
    sides: Object.entries(Object.groupBy(inRow, (c) => c.kind)).map(([kind, side]) => ({ kind, cards: side })),
  }));
}
