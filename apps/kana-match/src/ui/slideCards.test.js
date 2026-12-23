import { describe, it, expect, vi } from 'vitest';
import { slideCards, reducedMotion } from './slideCards.js';

function fakeCards(n) {
  return Array.from({ length: n }, (_, i) => ({
    getBoundingClientRect: () => ({ left: i * 100, top: 50, width: 80, height: 120 }),
    animate: vi.fn(() => ({ cancel: vi.fn(), onfinish: null })),
  }));
}
const call = (card) => {
  const [frames, timing] = card.animate.mock.calls[0];
  return { frames, timing, animation: card.animate.mock.results[0].value };
};

describe('slideCards (N1-N3)', () => {
  it('deals from the deck at the bottom middle, first card on top and first to leave', () => {
    const cards = fakeCards(3);
    slideCards(cards, 'deal', () => {});
    const [a, b, c] = cards.map(call);
    // jsdom's window is 1024 x 768; the deck's middle is 512, 768 - 24 - 60.
    expect(a.frames[0].transform).toContain(`translate(${512 - 40}px, ${684 - 110}px)`);
    expect(b.frames[0].transform).toContain(`translate(${512 - 140}px, ${684 - 110}px)`);
    expect(a.frames[1].transform).toBe('none');
    expect(a.timing.fill).toBe('backwards'); // waits on the deck, then belongs to the board again
    expect(a.timing.delay).toBe(0);
    expect(b.timing.delay).toBeLessThan(c.timing.delay);
    expect(a.frames[0].zIndex).toBeGreaterThan(b.frames[0].zIndex);
  });

  it('collects onto the deck, each card landing on top of the last', () => {
    const cards = fakeCards(3);
    slideCards(cards, 'collect', () => {});
    const [a, b] = cards.map(call);
    expect(a.frames[0].transform).toBe('none');
    expect(a.frames[1].transform).toContain(`translate(${512 - 40}px, ${684 - 110}px)`);
    expect(a.timing.fill).toBe('forwards');
    expect(b.frames[1].zIndex).toBeGreaterThan(a.frames[1].zIndex);
  });

  it.each(['deal', 'collect'])('%s stays short for the whole chart', (direction) => {
    const cards = fakeCards(208);
    slideCards(cards, direction, () => {});
    const { delay, duration } = call(cards.at(-1)).timing;
    expect(delay + duration).toBeLessThan(1500);
  });

  it('is done when the last card lands, and can be stopped', () => {
    const cards = fakeCards(3);
    const onDone = vi.fn();
    const stop = slideCards(cards, 'deal', onDone);
    expect(call(cards[0]).animation.onfinish).toBeNull();
    call(cards[2]).animation.onfinish();
    expect(onDone).toHaveBeenCalledOnce();
    stop();
    cards.forEach((c) => expect(call(c).animation.cancel).toHaveBeenCalledOnce());
  });

  it('N6: asks the system about reduced motion', () => {
    window.matchMedia = vi.fn(() => ({ matches: false }));
    expect(reducedMotion()).toBe(false);
    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });
});
