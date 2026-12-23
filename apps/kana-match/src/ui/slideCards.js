// Slides cards between the deck, at the bottom middle of the screen, and their own places on the board.

const SLIDE_MS = 420;
const GAP_MS = 60; // between one card and the next...
const SPREAD_MS = { deal: 900, collect: 600 }; // ...but never longer than this for all of them
const DECK_MARGIN = 24;

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function toDeck({ left, top, width, height }, i) {
  const x = window.innerWidth / 2 - (left + width / 2);
  const y = window.innerHeight - DECK_MARGIN - height / 2 - (top + height / 2);
  const tilt = ((i * 7) % 5) - 2; // a pile stacked by hand, not by machine
  return `translate(${x}px, ${y}px) rotate(${tilt * 2}deg)`;
}

// direction: 'deal' (deck to board) or 'collect' (board to deck). Returns a function that stops the motion.
export function slideCards(cards, direction, onDone) {
  const dealing = direction === 'deal';
  const gap = Math.min(GAP_MS, SPREAD_MS[direction] / cards.length);
  const places = cards.map((card) => card.getBoundingClientRect()); // all measured before any moves
  const animations = cards.map((card, i) => {
    const onBoard = { transform: 'none' };
    const onDeck = { transform: toDeck(places[i], i) };
    // The first card dealt lies on top of the deck; the last one collected does.
    const zIndex = dealing ? cards.length - i : i + 1;
    const frames = (dealing ? [onDeck, onBoard] : [onBoard, onDeck]).map((frame) => ({ ...frame, zIndex }));
    return card.animate(frames, {
      duration: SLIDE_MS,
      delay: i * gap,
      easing: dealing ? 'cubic-bezier(.2, .8, .3, 1)' : 'cubic-bezier(.5, 0, .7, .4)',
      fill: dealing ? 'backwards' : 'forwards',
    });
  });
  animations.at(-1).onfinish = onDone;
  return () => animations.forEach((animation) => animation.cancel());
}
