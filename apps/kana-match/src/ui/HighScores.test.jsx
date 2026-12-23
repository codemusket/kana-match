import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import HighScores from './HighScores.jsx';

const setupKey = 'hira-romaji:a:rows';
const list = [
  { setupKey, points: 1458, moves: 5, seconds: 42, date: '2026-01-02T12:00:00.000Z' },
  { setupKey, points: 415, moves: 7, seconds: 65, date: '2026-01-01T12:00:00.000Z' }];

describe('HighScores (F3/F4)', () => {
  it('lists points in order, with the setup, moves, time and date', () => {
    render(<HighScores list={list} />);
    const items = screen.getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual([expect.stringMatching(/1,458 points.*Hiragana ↔ Romaji · a row · shuffled rows.*5 moves.*0:42/), expect.stringMatching(/415 points.*7 moves.*1:05/)]);
    expect(items[0].querySelector('time')).toHaveAttribute('dateTime', list[0].date);
    expect(screen.queryByText('this game')).not.toBeInTheDocument();
  });

  it('marks only the ranked game', () => {
    render(<HighScores list={list} rank={2} />);
    const items = screen.getAllByRole('listitem');
    expect(items[0]).not.toHaveTextContent('this game');
    expect(items[1]).toHaveTextContent('this game');
  });

  it('renders nothing with no games', () => {
    const { container } = render(<HighScores list={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
