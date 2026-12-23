import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, within, act, fireEvent } from '@testing-library/react';
import Game from './Game.jsx';

const cfg = { mode: 'hira-romaji', rows: ['ya'] }; // 3 pairs: ya yu yo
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

  it('mismatch flips back after the delay', () => {
    vi.useFakeTimers();
    render(<Game config={cfg} random={fixedRandom} onExit={() => {}} mismatchDelay={500} />);
    const ids = screen.getAllByTestId('card').map((el) => el.dataset.cardId);
    const pairOf = (id) => id.split('-')[0];
    const a = ids[0];
    const b = ids.find((id) => pairOf(id) !== pairOf(a));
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
});
