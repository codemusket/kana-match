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
      list: async () => [],
      listAll: async () => [{ id: 1, setupKey: 'hira-romaji:a', name: 'Aki', moves: 9, seconds: 30, date: '2026-01-02T12:00:00.000Z' }],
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

  it('F1/F5: a win is saved for its setup and is still there after a remount', () => {
    const { unmount } = renderPastSplash(<App seed={3} />);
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
    renderPastSplash(<App seed={3} />);
    expect(screen.queryByRole('region', { name: /best games/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    expect(screen.getByRole('region', { name: /best games/i })).toHaveTextContent('5 moves');
  });

  it('F5: accepts any ScoreStore', () => {
    const scoreStore = { load: () => [{ moves: 12, seconds: 42, date: '2026-01-02T12:00:00.000Z' }], save: () => {} };
    renderPastSplash(<App scoreStore={scoreStore} />);
    expect(screen.getByRole('region', { name: /best games/i })).toHaveTextContent('12 moves');
  });

  it('G3: a shared board shows on setup and on the win banner, where I can enter my name', async () => {
    const sharedScores = {
      listAll: async () => [],
      list: vi.fn(async (key) => (key === 'hira-romaji:a:rows' ? [{ id: 1, name: 'Aki', moves: 9, seconds: 30, date: '2026-01-02T12:00:00.000Z' }] : [])),
      submit: vi.fn(async () => ({ id: 2 })),
    };
    renderPastSplash(<App seed={3} sharedScores={sharedScores} />);
    expect(screen.queryByText('Aki')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    expect(await screen.findByText('Aki')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(screen.queryByText('Aki')).not.toBeInTheDocument();
    for (const r of ['a', 'i', 'u', 'e', 'o']) {
      fireEvent.click(screen.getByTestId(`card-${r}-hiragana`));
      fireEvent.click(screen.getByTestId(`card-${r}-romaji`));
    }
    fireEvent.change(await screen.findByRole('textbox', { name: /your name/i }), { target: { value: 'Code' } });
    fireEvent.click(screen.getByRole('button', { name: /save/i }));
    await waitFor(() => expect(sharedScores.submit).toHaveBeenCalledWith('hira-romaji:a:rows', { name: 'Code', moves: 5, seconds: 0 }));
    await act(async () => {});
  });

  it('G3: asks for no board while no rows are picked', async () => {
    const sharedScores = { list: vi.fn(async () => []), listAll: async () => [] };
    renderPastSplash(<App sharedScores={sharedScores} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /^a row/i }));
    await act(async () => {});
    expect(sharedScores.list.mock.calls.map(([k]) => k)).toEqual(['hira-romaji:a,ka:rows', 'hira-romaji:a:rows']);
  });
});
