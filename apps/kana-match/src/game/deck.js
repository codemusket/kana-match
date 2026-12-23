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

// The chart as this mode plays it: `face` is the kana, `match` what it pairs with.
export function chartFor(mode, rows) {
  const [first, second] = kindsOf(mode);
  return chartLines(kanaFor(mode, rows)).map(({ items, ...line }) => ({
    ...line,
    cells: items.map((k) => ({ id: k.id, col: k.col, face: k[first], match: k[second] })),
  }));
}

// Places a sound's card in the chart cell of `spot`. In romaji modes the reading decides the match,
// so じ and ぢ share a pairId.
const toCard = (k, kind, kinds, spot = k) => ({
  id: `${k.id}-${kind}`,
  pairId: kinds.includes('romaji') ? k.romaji : k.id,
  row: k.row,
  line: spot.line,
  col: spot.col,
  kind,
  face: k[kind],
  romaji: k.romaji,
});

// Per kana row: first kind in chart order, then the second kind shuffled over the same chart cells.
export function buildDeck({ mode, rows, random = Math.random }) {
  const kinds = kindsOf(mode);
  const [first, second] = kinds;
  const kana = kanaFor(mode, rows);
  return rowsFor(mode, rows).flatMap((row) => {
    const inRow = kana.filter((k) => k.row === row);
    return [
      ...inRow.map((k) => toCard(k, first, kinds)),
      ...shuffle(inRow, random).map((k, i) => toCard(k, second, kinds, inRow[i])),
    ];
  });
}

// Groups a deck into chart lines, each with one side per card kind, in deck order.
export function deckLines(cards) {
  return chartLines(cards).map(({ row, label, items }) => ({
    row,
    label,
    sides: Object.entries(Object.groupBy(items, (c) => c.kind)).map(([kind, side]) => ({ kind, cards: side })),
  }));
}
