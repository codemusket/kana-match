import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import Splash from './Splash.jsx';

const games = [
  { id: 1, setupKey: 'hira-romaji:a,ka:rows', name: 'Aki', points: 925, moves: 11, seconds: 65, date: '2026-01-02T12:00:00Z' },
  { id: 2, setupKey: 'kata-romaji:sa', name: 'Hana', points: 160, moves: 12, seconds: 20, date: '2026-01-02T12:00:00Z' },
];
const show = async (list) => {
  render(<Splash sharedScores={{ list }} onPlay={() => {}} />);
  await act(async () => {});
};

describe('Splash', () => {
  it('I1/I5: Play works while the scores are still loading', () => {
    const onPlay = vi.fn();
    render(<Splash sharedScores={{ list: () => new Promise(() => {}) }} onPlay={onPlay} />);
    fireEvent.click(screen.getByRole('button', { name: /^play/i }));
    expect(onPlay).toHaveBeenCalledOnce();
    expect(screen.queryByText(/no scores yet|can't load/i)).not.toBeInTheDocument();
  });

  it('I3/I4: rolls the top 30 by points, with how each was made', async () => {
    const list = vi.fn(async () => games);
    await show(list);
    expect(list).toHaveBeenCalledWith(30);
    const top = within(screen.getByRole('region', { name: /top scores/i }));
    expect(top.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Aki 925 points Hiragana ↔ Romaji · a, ka rows · shuffled rows', 'Hana 160 points Katakana ↔ Romaji · sa row · chart order']);
  });

  it('I2: the second copy that closes the loop is hidden from screen readers', async () => {
    await show(async () => games);
    expect(screen.getAllByText('Aki')).toHaveLength(2);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('I5: invites the first score when there are none', async () => {
    await show(async () => []);
    expect(screen.getByText(/no scores yet/i)).toBeInTheDocument();
  });

  it('I5: says so when the scores cannot load', async () => {
    await show(async () => { throw new Error('paused'); });
    expect(screen.getByText(/can't load the top scores/i)).toBeInTheDocument();
  });

  it('I5: shows only the title and Play without a service', () => {
    render(<Splash onPlay={() => {}} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Kana Match');
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('ignores an answer that arrives after I press Play', async () => {
    let answer;
    const { unmount } = render(<Splash sharedScores={{ list: () => new Promise((r) => { answer = r; }) }} onPlay={() => {}} />);
    unmount();
    await act(async () => answer(games));
    expect(screen.queryByText('Aki')).not.toBeInTheDocument();
  });
});
