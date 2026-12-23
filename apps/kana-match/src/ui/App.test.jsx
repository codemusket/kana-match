import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import App, { seedFromSearch } from './App.jsx';

// The app opens on the splash screen (I1).
function renderPastSplash(ui) {
  const view = render(ui);
  fireEvent.click(screen.getByRole('button', { name: /^play/i }));
  return view;
}

describe('App', () => {
  beforeEach(() => window.localStorage.clear());

  it('seedFromSearch reads ?seed=N', () => {
    expect(seedFromSearch('?seed=12')).toBe(12);
    expect(seedFromSearch('')).toBeNull();
    expect(seedFromSearch('?seed=abc')).toBeNull();
  });

  it('I1: opens on the splash with top scores; leaving a game goes back to setup', async () => {
    const sharedScores = {
      list: async () => [{ id: 1, setupKey: 'hira-romaji:a', name: 'Aki', points: 180, moves: 9, seconds: 30, date: '2026-01-02T12:00:00.000Z' }],
    };
    render(<App seed={3} sharedScores={sharedScores} />);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(await screen.findByRole('region', { name: /top scores/i })).toHaveTextContent('Aki');
    fireEvent.click(screen.getByRole('button', { name: /^play/i }));
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    fireEvent.click(screen.getByRole('button', { name: /change setup/i }));
    expect(screen.getByRole('checkbox', { name: /^ka row/i })).toBeInTheDocument();
    await act(async () => {});
  });

  it('goes setup -> game -> setup, keeping config', () => {
    renderPastSplash(<App seed={3} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(screen.getAllByRole('button', { name: /face-down card/i })).toHaveLength(10);
    fireEvent.click(screen.getByRole('button', { name: /change setup/i }));
    expect(screen.getByRole('checkbox', { name: /^ka row/i })).not.toBeChecked();
  });

  it('works unseeded', () => {
    renderPastSplash(<App />);
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(screen.getAllByRole('button', { name: /face-down card/i })).toHaveLength(20);
  });

  const winRowA = () => {
    fireEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    for (const r of ['a', 'i', 'u', 'e', 'o']) {
      fireEvent.click(screen.getByTestId(`card-${r}-hiragana`));
      fireEvent.click(screen.getByTestId(`card-${r}-romaji`));
    }
  };

  it('F1/F4/F5: a win is saved, shows whatever setup is picked, and is still there after a remount', () => {
    const best = () => screen.getByRole('region', { name: /best games/i });
    const { unmount } = renderPastSplash(<App seed={3} />);
    winRowA();
    expect(best()).toHaveTextContent('500 points');
    fireEvent.click(screen.getByRole('button', { name: /change setup/i }));
    expect(best()).toHaveTextContent('500 points');
    fireEvent.click(screen.getByRole('radio', { name: /katakana ↔ romaji/i }));
    expect(best()).toHaveTextContent('500 points');

    unmount();
    renderPastSplash(<App seed={3} />);
    expect(best()).toHaveTextContent('500 points');
  });

  it('F5: accepts any ScoreStore', () => {
    const list = [{ moves: 12, seconds: 42, date: '2026-01-02T12:00:00.000Z' }];
    const scoreStore = { load: () => list, loadAll: () => [{ setupKey: 'hira-romaji:a,ka:rows', list }], save: () => {} };
    renderPastSplash(<App scoreStore={scoreStore} />);
    expect(screen.getByRole('region', { name: /best games/i })).toHaveTextContent('938 points');
  });

  it('G3: the shared board shows on setup and on the win banner, where I can enter my name', async () => {
    const sharedScores = {
      list: vi.fn(async () => [{ id: 1, setupKey: 'hira-romaji:a', name: 'Aki', points: 180, moves: 9, seconds: 30, date: '2026-01-02T12:00:00.000Z' }]),
      submit: vi.fn(async () => ({ id: 2 })),
    };
    renderPastSplash(<App seed={3} sharedScores={sharedScores} />);
    expect(await screen.findByText('Aki')).toBeInTheDocument();
    winRowA();
    fireEvent.change(await screen.findByRole('textbox', { name: /your name/i }), { target: { value: 'Code' } });
    fireEvent.click(screen.getByRole('button', { name: /save/i }));
    await waitFor(() => expect(sharedScores.submit).toHaveBeenCalledWith('hira-romaji:a:rows', { name: 'Code', moves: 5, seconds: 0 }));
    await act(async () => {});
  });

  it('M6/M7: a win is logged, shows as my memory on the banner and on setup, and survives a remount', () => {
    const memory = () => screen.queryByRole('region', { name: 'Your memory' });
    const { unmount } = renderPastSplash(<App seed={3} />);
    expect(memory()).not.toBeInTheDocument();
    winRowA();
    expect(memory()).toHaveTextContent('up to 5 pairs, shuffled rows');
    fireEvent.click(screen.getByRole('button', { name: /change setup/i }));
    expect(memory()).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Whole board' })); // no games like that yet
    expect(memory()).not.toBeInTheDocument();
    unmount();

    renderPastSplash(<App seed={3} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    expect(memory()).toBeInTheDocument();
  });

  it('M6: accepts any GameLog', () => {
    const gameLog = { load: () => [{ setupKey: 'hira-romaji:a,ka:rows', slips: 10, date: '2026-01-02T12:00:00.000Z' }], save: vi.fn() };
    renderPastSplash(<App seed={3} gameLog={gameLog} />);
    expect(screen.getByRole('img', { name: 'Perfection of your last game: 50%' })).toBeInTheDocument();
    winRowA();
    expect(gameLog.save).toHaveBeenCalledExactlyOnceWith([...gameLog.load(), { setupKey: 'hira-romaji:a:rows', slips: 0, date: expect.any(String) }]);
  });
});
