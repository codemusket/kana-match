import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Memory from './Memory.jsx';

const show = (values, trend) => render(<Memory progress={{ values, trend, board: '6 to 10 pairs, shuffled rows' }} />);

describe('Memory (M7/M8)', () => {
  it('shows nothing before the first game', () => {
    const { container } = show([], { needed: 6 });
    expect(container).toBeEmptyDOMElement();
  });

  it('charts each game, oldest first, and says what it compares', () => {
    show([50, 80, 100], { needed: 3 });
    expect(screen.getByRole('region', { name: 'Your memory' })).toHaveTextContent('6 to 10 pairs, shuffled rows');
    expect(screen.getByRole('img', { name: 'Perfection of your last 3 games, oldest first: 50%, 80%, 100%' })).toBeInTheDocument();
    expect(screen.getAllByTestId('game-dot')).toHaveLength(3);
    expect(screen.getByText('3 more games on boards like this to see if you are improving.')).toBeInTheDocument();
  });

  it('one game is a single dot', () => {
    show([90], { needed: 1 });
    expect(screen.getByRole('img', { name: 'Perfection of your last game: 90%' })).toBeInTheDocument();
    expect(screen.getByText('1 more game on boards like this to see if you are improving.')).toBeInTheDocument();
  });

  it.each([
    [50, 70, 'Your memory is improving: 50% → 70%'],
    [70, 50, 'Your memory slipped a little: 70% → 50%'],
    [70, 70, 'Your memory is holding steady at 70%'],
    [70, 74, 'Your memory is holding steady at 74%'],
  ])('from %i to %i', (before, now, text) => {
    show([before, now], { needed: 0, count: 3, before, now });
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByText('Average of the first 3 and the latest 3 games shown.')).toBeInTheDocument();
  });
});
