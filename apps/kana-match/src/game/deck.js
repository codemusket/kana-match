import { getKana } from '../kana/index.js';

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

const toCard = (k, kind) => ({
  id: `${k.romaji}-${kind}`,
  pairId: k.romaji,
  row: k.row,
  kind,
  face: k[kind],
  romaji: k.romaji,
});

// Each kana row becomes two lines: first kind in chart order, second kind shuffled within the row.
export function buildDeck({ mode, rows, random = Math.random }) {
  const kinds = MODE_KINDS[mode];
  if (!kinds) throw new Error(`Unknown pair mode: ${mode}`);
  const [first, second] = kinds;
  const kana = getKana({ rows });
  return [...new Set(kana.map((k) => k.row))].flatMap((row) => {
    const inRow = kana.filter((k) => k.row === row);
    return [...inRow.map((k) => toCard(k, first)), ...shuffle(inRow.map((k) => toCard(k, second)), random)];
  });
}

// Groups a deck into its display lines: one per kana row and card kind, in deck order.
export function deckLines(cards) {
  return Object.values(Object.groupBy(cards, (c) => `${c.row}-${c.kind}`))
    .map((line) => ({ row: line[0].row, kind: line[0].kind, cards: line }));
}
