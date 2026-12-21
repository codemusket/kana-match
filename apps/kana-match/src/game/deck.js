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

export function buildDeck({ mode, rows, random = Math.random }) {
  const kinds = MODE_KINDS[mode];
  if (!kinds) throw new Error(`Unknown pair mode: ${mode}`);
  const cards = getKana({ rows }).flatMap((k) =>
    kinds.map((kind) => ({
      id: `${k.romaji}-${kind}`,
      pairId: k.romaji,
      kind,
      face: k[kind],
      romaji: k.romaji,
    })),
  );
  return shuffle(cards, random);
}
