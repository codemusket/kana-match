import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, within, act, fireEvent } from '@testing-library/react';
import Game from './Game.jsx';

const cfg = { mode: 'hira-romaji', rows: ['ya'], order: 'rows' }; // 3 pairs: ya yu yo
const fixedRandom = () => 0; // deterministic order

const card = (label) => screen.getAllByRole('button').find((b) => b.getAttribute('aria-label') === label);
const downCards = () => screen.getAllByRole('button', { name: /face-down card/i });

afterEach(() => vi.useRealTimers());

describe('Game (D2/D5/D6)', () => {
  it('renders all cards face down with counters', () => {
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} />);
    expect(downCards()).toHaveLength(6);
    expect(screen.getByText(/moves: 0/i)).toBeInTheDocument();
    expect(screen.getByText(/pairs: 0 \/ 3/i)).toBeInTheDocument();
  });

  it('D2a: one kana row renders as two labelled lines', () => {
    render(<Game config={{ mode: 'hira-romaji', rows: ['a'] }} random={fixedRandom} onExit={() => {}} />);
    const lines = screen.getAllByRole('group');
    expect(lines.map((l) => l.getAttribute('aria-label'))).toEqual(['a row, hiragana', 'a row, romaji']);
    lines.forEach((l) => expect(within(l).getAllByRole('button')).toHaveLength(5));
  });

  it('D2a: each row has its chart label, and nothing hints at vowels', () => {
    render(<Game config={{ mode: 'hira-romaji', rows: ['a', 'ka', 'wa'] }} random={fixedRandom} onExit={() => {}} />);
    expect(screen.getAllByTestId('row-label').map((el) => el.textContent)).toEqual(['a', 'k', 'w']);
    expect(screen.getAllByRole('group')).toHaveLength(6);
  });

  it('C5a/D2c/D2d: names both sides, and after a flip blocks its own side for free', () => {
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} />);
    const sides = () => screen.getAllByTestId('side').map((el) => [el.textContent, el.className]);
    expect(sides()).toEqual([['Hiragana', 'side side--kana'], ['Romaji', 'side side--answers']]);
    fireEvent.click(screen.getByTestId('card-ya-hiragana'));
    expect(sides().map(([, c]) => c)).toEqual(['side side--kana side--off', 'side side--answers side--next']);
    expect(screen.getByTestId('card-yu-hiragana')).toBeDisabled();
    expect(screen.getByTestId('card-yu-romaji')).toBeEnabled();
    fireEvent.click(screen.getByTestId('card-yu-hiragana'));
    expect(screen.getByText('Moves: 0')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('card-ya-romaji'));
    expect(screen.getByText('Moves: 1')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('card-yu-romaji'));
    expect(sides().map(([, c]) => c)).toEqual(['side side--kana side--next', 'side side--answers side--off']);
  });

  it('D2b: a full shuffle is one unlabelled board', () => {
    render(<Game config={{ mode: 'hira-romaji', rows: ['a', 'ka'], order: 'all' }} random={fixedRandom} onExit={() => {}} />);
    expect(screen.queryByTestId('row-label')).not.toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: 'all cards' })).getAllByRole('button')).toHaveLength(20);
    expect(screen.queryByTestId('side')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('card-a-hiragana'));
    fireEvent.click(screen.getByTestId('card-i-hiragana'));
    expect(screen.getByText('Moves: 1')).toBeInTheDocument();
  });

  it('mismatch flips back after the delay', () => {
    vi.useFakeTimers();
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} mismatchDelay={500} />);
    const ids = screen.getAllByTestId('card').map((el) => el.dataset.cardId);
    const pairOf = (id) => id.split('-')[0];
    const a = ids[0];
    const b = ids.find((id) => pairOf(id) !== pairOf(a) && id.endsWith('romaji'));
    fireEvent.click(screen.getByTestId(`card-${a}`));
    fireEvent.click(screen.getByTestId(`card-${b}`));
    expect(downCards()).toHaveLength(4);
    expect(screen.getByText(/moves: 1/i)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(500));
    expect(downCards()).toHaveLength(6);
  });

  it('matching all pairs shows the win banner; buttons work', () => {
    const onExit = vi.fn();
    render(<Game config={cfg} random={fixedRandom} onExit={onExit} />);
    for (const r of ['ya', 'yu', 'yo']) {
      fireEvent.click(screen.getByTestId(`card-${r}-hiragana`));
      fireEvent.click(screen.getByTestId(`card-${r}-romaji`));
    }
    expect(screen.getByText(/pairs: 3 \/ 3/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /やった/ })).toBeInTheDocument();
    expect(screen.getByText(/3 moves/i)).toBeInTheDocument();
    expect(card('matched hiragana や (ya)')).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /play again/i }));
    expect(downCards()).toHaveLength(6);
    expect(screen.getByText(/moves: 0/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /change setup/i }));
    expect(onExit).toHaveBeenCalled();
  });

  it('C3: a third card is ignored while a mismatch is showing', () => {
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} />);
    for (const id of ['ya-hiragana', 'yu-romaji', 'yo-romaji']) fireEvent.click(screen.getByTestId(`card-${id}`));
    expect(downCards()).toHaveLength(4);
    expect(screen.getByText(/moves: 1/i)).toBeInTheDocument();
  });

  it('F7: the timer starts at the first flip, stops on the win and resets', () => {
    vi.useFakeTimers();
    const onWin = vi.fn(() => ({ list: [], rank: null }));
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} onWin={onWin} />);
    const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
    wait(5000);
    expect(screen.getByText('Time: 0:00')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('card-ya-hiragana'));
    wait(65000);
    expect(screen.getByText('Time: 1:05')).toBeInTheDocument();
    for (const id of ['ya-romaji', 'yu-hiragana', 'yu-romaji', 'yo-hiragana', 'yo-romaji']) {
      fireEvent.click(screen.getByTestId(`card-${id}`));
    }
    expect(onWin).toHaveBeenCalledExactlyOnceWith({ moves: 3, seconds: 65, slips: 0 });
    wait(5000);
    expect(screen.getByText('Time: 1:05')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /play again/i }));
    expect(screen.getByText('Time: 0:00')).toBeInTheDocument();
  });

  it('P5: the win banner shows the points and what they are made of', () => {
    vi.useFakeTimers();
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} mismatchDelay={500} />);
    fireEvent.click(screen.getByTestId('card-ya-hiragana'));
    fireEvent.click(screen.getByTestId('card-yu-romaji'));
    act(() => vi.advanceTimersByTime(20000));
    for (const r of ['ya', 'yu', 'yo']) {
      fireEvent.click(screen.getByTestId(`card-${r}-hiragana`));
      fireEvent.click(screen.getByTestId(`card-${r}-romaji`));
    }
    expect(screen.getByText('270 points')).toBeInTheDocument();
    expect(screen.getByText('3 pairs +300, 1 miss −10, 0:20 −20')).toBeInTheDocument();
  });

  it('P5: a slow game still gets the minimum, and says so', () => {
    vi.useFakeTimers();
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} mismatchDelay={500} />);
    fireEvent.click(screen.getByTestId('card-ya-hiragana'));
    act(() => vi.advanceTimersByTime(600000));
    fireEvent.click(screen.getByTestId('card-ya-romaji'));
    for (const r of ['yu', 'yo']) {
      fireEvent.click(screen.getByTestId(`card-${r}-hiragana`));
      fireEvent.click(screen.getByTestId(`card-${r}-romaji`));
    }
    expect(screen.getByText('30 points')).toBeInTheDocument();
    expect(screen.getByText('3 pairs +300, 0 misses −0, 10:00 −600 (30 is the minimum)')).toBeInTheDocument();
  });

  it('F3: reports a win once and shows the returned list, then clears it on Play again', () => {
    const setupKey = 'hira-romaji:ya:rows';
    const list = [{ setupKey, points: 300, moves: 3, seconds: 0, date: '2026-01-02T12:00:00.000Z' }, { setupKey, points: 208, moves: 8, seconds: 42, date: '2026-01-01T12:00:00.000Z' }];
    const onWin = vi.fn(() => ({ list, rank: 1 }));
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} onWin={onWin} />);
    const win = () => ['ya', 'yu', 'yo'].forEach((r) => {
      fireEvent.click(screen.getByTestId(`card-${r}-hiragana`));
      fireEvent.click(screen.getByTestId(`card-${r}-romaji`));
    });
    win();
    expect(onWin).toHaveBeenCalledExactlyOnceWith({ moves: 3, seconds: 0, slips: 0 });
    const items = within(screen.getByRole('region', { name: /best games/i })).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('this game');

    fireEvent.click(screen.getByRole('button', { name: /play again/i }));
    expect(screen.queryByRole('region', { name: /best games/i })).not.toBeInTheDocument();
    win();
    expect(onWin).toHaveBeenCalledTimes(2);
  });

  it('M1/M4/M5: the dial moves live on a slip, not on bad luck, and the win banner explains it', () => {
    vi.useFakeTimers();
    const onWin = vi.fn(() => ({ list: [], rank: null }));
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} onWin={onWin} mismatchDelay={500} />);
    const dials = () => screen.getAllByRole('meter', { name: 'Perfection' }).map((el) => el.getAttribute('aria-valuenow'));
    const move = (first, second) => {
      fireEvent.click(screen.getByTestId(`card-${first}-hiragana`));
      fireEvent.click(screen.getByTestId(`card-${second}-romaji`));
      act(() => vi.advanceTimersByTime(500));
    };
    expect(dials()).toEqual(['100']);
    move('ya', 'yu');
    expect(dials()).toEqual(['100']);
    move('yu', 'yo'); // yu's match was already seen
    expect(dials()).toEqual(['75']);
    for (const r of ['ya', 'yu', 'yo']) move(r, r);
    expect(within(screen.getByRole('dialog')).getByRole('meter')).toHaveAttribute('aria-valuenow', '75');
    expect(screen.getByText('1 avoidable miss: a card you had seen gave it away.')).toBeInTheDocument();
    expect(onWin).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slips: 1 }));

    fireEvent.click(screen.getByRole('button', { name: /play again/i }));
    expect(dials()).toEqual(['100']);
  });

  it('P7/R3/R4: points and par move live, and the win banner gives the result against par', () => {
    vi.useFakeTimers();
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} mismatchDelay={500} />);
    const move = (first, second) => {
      fireEvent.click(screen.getByTestId(`card-${first}-hiragana`));
      fireEvent.click(screen.getByTestId(`card-${second}-romaji`));
      act(() => vi.advanceTimersByTime(500));
    };
    const shows = (points, standing) => {
      expect(screen.getByTestId('live-points')).toHaveTextContent(points);
      expect(screen.getByTestId('par')).toHaveTextContent(`Par 4: ${standing}`);
    };
    shows('0 points', 'on par');
    move('ya', 'ya');
    shows('100 points', 'on par'); // 1 move + 2.5 expected
    move('yu', 'yo');
    move('yu', 'yo');
    move('yu', 'yo'); // knew better twice
    shows('68 points', '2 over'); // 4 moves + 2 known pairs
    move('yu', 'yu');
    move('yo', 'yo');
    expect(screen.getByText('All pairs in 6 moves, 2 over par (4).')).toBeInTheDocument();
    expect(screen.queryByTestId('par')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /play again/i }));
    shows('0 points', 'on par');
    move('ya', 'ya');
    move('yu', 'yu');
    shows('199 points', '1 under');
    move('yo', 'yo');
    expect(screen.getByText('All pairs in 3 moves, 1 under par (4).')).toBeInTheDocument();
  });

  it('R4: matching par exactly is said as such', () => {
    vi.useFakeTimers();
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} mismatchDelay={500} />);
    for (const [first, second] of [['ya', 'yu'], ['ya', 'ya'], ['yu', 'yu'], ['yo', 'yo']]) {
      fireEvent.click(screen.getByTestId(`card-${first}-hiragana`));
      fireEvent.click(screen.getByTestId(`card-${second}-romaji`));
      act(() => vi.advanceTimersByTime(500));
    }
    expect(screen.getByText('All pairs in 4 moves, right on par (4).')).toBeInTheDocument();
  });
});

describe('Game: dealing the cards (Epic N)', () => {
  let landing; // onfinish of the card that lands last

  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = () => ({ matches: false });
    landing = null;
    Element.prototype.animate = vi.fn(() => {
      landing = { cancel: vi.fn(), onfinish: null };
      return landing;
    });
  });
  afterEach(() => { delete Element.prototype.animate; });

  const land = () => act(() => landing.onfinish());
  const phase = () => screen.getByTestId('game').dataset.phase;
  const win = () => ['ya', 'yu', 'yo'].forEach((r) => {
    fireEvent.click(screen.getByTestId(`card-${r}-hiragana`));
    fireEvent.click(screen.getByTestId(`card-${r}-romaji`));
  });
  const setup = () => {
    const onWin = vi.fn(() => ({ list: [], rank: null }));
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} onWin={onWin} />);
    return onWin;
  };

  it('N1/N5: deals every card, off the clock', () => {
    setup();
    expect(phase()).toBe('deal');
    expect(Element.prototype.animate).toHaveBeenCalledTimes(6);
    act(() => vi.advanceTimersByTime(3000));
    land();
    expect(phase()).toBe('play');
    expect(screen.getByText('Time: 0:00')).toBeInTheDocument();
  });

  it('N2/N5: shows the finished board, collects it, then opens the banner; saved at the last match', () => {
    const onWin = setup();
    land();
    win();
    expect(onWin).toHaveBeenCalledOnce();
    expect(phase()).toBe('admire');
    expect(card('matched hiragana や (ya)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /change setup/i })).toBeDisabled();
    act(() => vi.advanceTimersByTime(1000));
    expect(phase()).toBe('collect');
    expect(downCards()).toHaveLength(6);
    expect(Element.prototype.animate).toHaveBeenCalledTimes(12);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    land();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onWin).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: /play again/i }));
    expect(phase()).toBe('deal');
    expect(Element.prototype.animate).toHaveBeenCalledTimes(18);
  });

  it('N4: a tap or a key skips each part', () => {
    setup();
    fireEvent.pointerDown(document.body);
    expect(phase()).toBe('play');
    win();
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /play again/i }));
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(phase()).toBe('play');
    win();
    act(() => vi.advanceTimersByTime(1000));
    expect(phase()).toBe('collect');
    fireEvent.pointerDown(document.body);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('N4: a card can be flipped while others are still being dealt', () => {
    setup();
    fireEvent.click(screen.getByTestId('card-ya-hiragana'));
    expect(phase()).toBe('deal');
    expect(downCards()).toHaveLength(5);
  });

  it('N6: with reduced motion nothing moves', () => {
    window.matchMedia = () => ({ matches: true });
    setup();
    expect(phase()).toBe('play');
    win();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(Element.prototype.animate).not.toHaveBeenCalled();
  });
});
