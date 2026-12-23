import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Setup from './Setup.jsx';

describe('Setup (D1)', () => {
  it('defaults to hiragana-romaji with rows a and ka', async () => {
    const onStart = vi.fn();
    render(<Setup onStart={onStart} />);
    expect(screen.getByRole('radio', { name: /hiragana ↔ romaji/i })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /^a row/i })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /^ka row/i })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /^sa row/i })).not.toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(onStart).toHaveBeenCalledWith({ mode: 'hira-romaji', rows: ['a', 'ka'] });
  });

  it('uses the initial config and lets me change mode and rows', async () => {
    const onStart = vi.fn();
    render(<Setup initial={{ mode: 'hira-kata', rows: ['sa'] }} onStart={onStart} />);
    expect(screen.getByRole('radio', { name: /hiragana ↔ katakana/i })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: /katakana ↔ romaji/i }));
    await userEvent.click(screen.getByRole('checkbox', { name: /^sa row/i }));
    await userEvent.click(screen.getByRole('checkbox', { name: /^ma row/i }));
    await userEvent.click(screen.getByRole('checkbox', { name: /^a row/i }));
    await userEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(onStart).toHaveBeenCalledWith({ mode: 'kata-romaji', rows: ['a', 'ma'] });
  });

  it('disables start with no rows selected', async () => {
    render(<Setup initial={{ mode: 'hira-romaji', rows: ['a'] }} onStart={() => {}} />);
    await userEvent.click(screen.getByRole('checkbox', { name: /^a row/i }));
    expect(screen.getByRole('button', { name: /start/i })).toBeDisabled();
  });

  it('F4: shows the best games for the setup picked right now', async () => {
    const scoresFor = ({ mode, rows }) =>
      (mode === 'hira-romaji' && rows.join() === 'a' ? [{ moves: 6, seconds: 42, date: '2026-01-02T12:00:00.000Z' }] : []);
    render(<Setup scoresFor={scoresFor} onStart={() => {}} />);
    expect(screen.queryByRole('region', { name: /best games/i })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    expect(screen.getByRole('region', { name: /best games/i })).toHaveTextContent('6 moves');
    await userEvent.click(screen.getByRole('radio', { name: /hiragana ↔ katakana/i }));
    expect(screen.queryByRole('region', { name: /best games/i })).not.toBeInTheDocument();
  });
});
