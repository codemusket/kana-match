import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Setup from './Setup.jsx';
import { ROWS } from '../kana/index.js';

describe('Setup (D1)', () => {
  it('defaults to hiragana-romaji with rows a and ka', async () => {
    const onStart = vi.fn();
    render(<Setup onStart={onStart} />);
    expect(screen.getByRole('radio', { name: /hiragana ↔ romaji/i })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /^a row/i })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /^ka row/i })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /^sa row/i })).not.toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(onStart).toHaveBeenCalledWith({ mode: 'hira-romaji', rows: ['a', 'ka'], order: 'rows' });
  });

  it('uses the initial config and lets me change mode and rows', async () => {
    const onStart = vi.fn();
    render(<Setup initial={{ mode: 'hira-kata', rows: ['sa'], order: 'rows' }} onStart={onStart} />);
    expect(screen.getByRole('radio', { name: /hiragana ↔ katakana/i })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: /katakana ↔ romaji/i }));
    await userEvent.click(screen.getByRole('checkbox', { name: /^sa row/i }));
    await userEvent.click(screen.getByRole('checkbox', { name: /^ma row/i }));
    await userEvent.click(screen.getByRole('checkbox', { name: /^a row/i }));
    await userEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(onStart).toHaveBeenCalledWith({ mode: 'kata-romaji', rows: ['a', 'ma'], order: 'rows' });
  });

  it('B4: lets me choose the shuffle, within rows by default', async () => {
    const onStart = vi.fn();
    render(<Setup onStart={onStart} />);
    expect(screen.getByRole('radio', { name: 'Within each row' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Whole board' }));
    await userEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(onStart).toHaveBeenCalledWith({ mode: 'hira-romaji', rows: ['a', 'ka'], order: 'all' });
  });

  it('disables start with no rows selected', async () => {
    render(<Setup initial={{ mode: 'hira-romaji', rows: ['a'], order: 'rows' }} onStart={() => {}} />);
    await userEvent.click(screen.getByRole('checkbox', { name: /^a row/i }));
    expect(screen.getByRole('button', { name: /start/i })).toBeDisabled();
  });

  it('H6: shows the chart, with each kana above what it matches', async () => {
    render(<Setup onStart={() => {}} />);
    const chart = (name) => screen.queryByRole('group', { name });
    expect(chart('Basic')).toHaveTextContent('aiueo');
    expect(chart('Basic')).toHaveTextContent('かkaきkiくkuけkeこko');
    expect(chart('Dakuten and handakuten')).toHaveTextContent('ぢji');
    expect(chart('Combinations')).toHaveTextContent('しゃshaしゅshuしょsho');
    expect(chart('Extra katakana')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: /hiragana ↔ katakana/i }));
    expect(chart('Basic')).toHaveTextContent('かカきキ');
    await userEvent.click(screen.getByRole('radio', { name: /katakana ↔ romaji/i }));
    expect(chart('Combinations')).toHaveTextContent('シェshe');
    expect(chart('Extra katakana')).toHaveTextContent('ヴァva');
  });

  it('H6a: All picks every row of the mode, then clears them', async () => {
    const onStart = vi.fn();
    render(<Setup onStart={onStart} />);
    const all = screen.getByRole('checkbox', { name: 'All rows' });
    expect(all).toBePartiallyChecked();
    await userEvent.click(all);
    expect(all).toBeChecked();
    expect(all).not.toBePartiallyChecked();
    await userEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(onStart).toHaveBeenCalledWith({ mode: 'hira-romaji', rows: ROWS.slice(0, 26), order: 'rows' });
    await userEvent.click(all);
    expect(all).not.toBeChecked();
    expect(all).not.toBePartiallyChecked();
    expect(screen.getByRole('button', { name: /start/i })).toBeDisabled();
  });

  it('H6a: a section toggle changes only its own rows', async () => {
    const onStart = vi.fn();
    render(<Setup initial={{ mode: 'kata-romaji', rows: ['ka', 'fa'], order: 'rows' }} onStart={onStart} />);
    const section = (name) => screen.getByRole('checkbox', { name });
    await userEvent.click(section('All Dakuten and handakuten'));
    expect(section('All Dakuten and handakuten')).toBeChecked();
    expect(section('All Basic')).toBePartiallyChecked();
    expect(section('All Combinations')).not.toBeChecked();
    await userEvent.click(section('All Extra katakana'));
    await userEvent.click(section('All Extra katakana'));
    await userEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(onStart).toHaveBeenCalledWith({ mode: 'kata-romaji', rows: ['ka', 'ga', 'za', 'da', 'ba', 'pa'], order: 'rows' });
  });

  it('H5/H6a: clearing all leaves hidden katakana-only rows picked', async () => {
    render(<Setup initial={{ mode: 'hira-romaji', rows: ['fa'], order: 'rows' }} onStart={() => {}} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'All rows' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'All rows' }));
    await userEvent.click(screen.getByRole('radio', { name: /katakana ↔ romaji/i }));
    expect(screen.getByRole('checkbox', { name: 'fa row' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'a row' })).not.toBeChecked();
  });

  it('H5: katakana-only rows are ignored in other modes and come back', async () => {
    const onStart = vi.fn();
    render(<Setup initial={{ mode: 'kata-romaji', rows: ['fa'], order: 'rows' }} onStart={onStart} />);
    await userEvent.click(screen.getByRole('radio', { name: /hiragana ↔ romaji/i }));
    expect(screen.getByRole('button', { name: /start/i })).toBeDisabled();
    await userEvent.click(screen.getByRole('checkbox', { name: /^a row/i }));
    await userEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(onStart).toHaveBeenLastCalledWith({ mode: 'hira-romaji', rows: ['a'], order: 'rows' });
    await userEvent.click(screen.getByRole('radio', { name: /katakana ↔ romaji/i }));
    await userEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(onStart).toHaveBeenLastCalledWith({ mode: 'kata-romaji', rows: ['a', 'fa'], order: 'rows' });
  });

  it('F4: shows my best games', () => {
    render(<Setup best={[{ setupKey: 'hira-romaji:a:rows', points: 458, moves: 6, seconds: 32, date: '2026-01-02T12:00:00.000Z' }]} onStart={() => {}} />);
    expect(screen.getByRole('region', { name: /best games/i })).toHaveTextContent('458 points');
  });

  it('P5: says how points work and what the setup is worth', async () => {
    render(<Setup onStart={() => {}} />);
    expect(screen.getByText(/100 points a pair, 200 on the whole board/i)).toBeInTheDocument();
    expect(screen.getByText(/^Worth up to 1,000 points/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Whole board' }));
    expect(screen.getByText(/^Worth up to 2,000 points/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'a row' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'ka row' }));
    expect(screen.queryByText(/worth up to/i)).not.toBeInTheDocument();
  });

  it('R4: shows the par of the picked setup', async () => {
    render(<Setup onStart={() => {}} />);
    expect(screen.getByText('Worth up to 1,000 points · Par 14 moves')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Whole board' }));
    expect(screen.getByText('Worth up to 2,000 points · Par 16 moves')).toBeInTheDocument();
  });
});
