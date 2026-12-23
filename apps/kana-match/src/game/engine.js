// Pure memory-game rules. State is immutable; every function returns new state
// (or the same object when the action is ignored).

export function newGame(cards) {
  return { cards, faceUp: [], matched: [], moves: 0, pending: false };
}

const cardOf = (g, id) => g.cards.find((c) => c.id === id);
const isPair = (a, b) => a.pairId === b.pairId && a.kind !== b.kind;

export function flip(g, id) {
  if (g.pending || !cardOf(g, id) || g.faceUp.includes(id) || g.matched.includes(id)) return g;
  if (g.faceUp.length === 0) return { ...g, faceUp: [id] };

  const [first] = g.faceUp;
  const moves = g.moves + 1;
  if (isPair(cardOf(g, first), cardOf(g, id))) {
    return { ...g, faceUp: [], matched: [...g.matched, first, id], moves };
  }
  return { ...g, faceUp: [first, id], moves, pending: true };
}

export function settle(g) {
  return g.pending ? { ...g, faceUp: [], pending: false } : g;
}

export const isWon = (g) => g.matched.length === g.cards.length;
