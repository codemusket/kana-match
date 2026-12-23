import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App, { seedFromSearch } from './App.jsx';

describe('App', () => {
  beforeEach(() => window.localStorage.clear());

  it('seedFromSearch reads ?seed=N', () => {
    expect(seedFromSearch('?seed=12')).toBe(12);
    expect(seedFromSearch('')).toBeNull();
    expect(seedFromSearch('?seed=abc')).toBeNull();
  });

  it('goes setup -> game -> setup, keeping config', () => {
    render(<App seed={3} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(screen.getAllByRole('button', { name: /face-down card/i })).toHaveLength(10);
    fireEvent.click(screen.getByRole('button', { name: /change setup/i }));
    expect(screen.getByRole('checkbox', { name: /^ka row/i })).not.toBeChecked();
  });

  it('works unseeded', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(screen.getAllByRole('button', { name: /face-down card/i })).toHaveLength(20);
  });

  it('F1/F5: a win is saved for its setup and is still there after a remount', () => {
    const { unmount } = render(<App seed={3} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    for (const r of ['a', 'i', 'u', 'e', 'o']) {
      fireEvent.click(screen.getByTestId(`card-${r}-hiragana`));
      fireEvent.click(screen.getByTestId(`card-${r}-romaji`));
    }
    expect(screen.getByRole('region', { name: /best games/i })).toHaveTextContent('5 moves');
    fireEvent.click(screen.getByRole('button', { name: /change setup/i }));
    expect(screen.getByRole('region', { name: /best games/i })).toHaveTextContent('5 moves');

    unmount();
    render(<App seed={3} />);
    expect(screen.queryByRole('region', { name: /best games/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    expect(screen.getByRole('region', { name: /best games/i })).toHaveTextContent('5 moves');
  });

  it('F5: accepts any ScoreStore', () => {
    const scoreStore = { load: () => [{ moves: 12, seconds: 42, date: '2026-01-02T12:00:00.000Z' }], save: () => {} };
    render(<App scoreStore={scoreStore} />);
    expect(screen.getByRole('region', { name: /best games/i })).toHaveTextContent('12 moves');
  });
});
