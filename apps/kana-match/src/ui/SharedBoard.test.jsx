import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SharedBoard from './SharedBoard.jsx';
import { addScore } from '../scores/scores.js';

const date = '2026-01-02T12:00:00.000Z';
const row = (id, name, moves, seconds = 30) => ({ id, name, moves, seconds, date });

// In-memory SharedScores.
function memoryBoard(initial = []) {
  let list = initial;
  return {
    list: vi.fn(async () => list),
    submit: vi.fn(async (_, score) => {
      const id = list.length + 100;
      list = addScore(list, { ...score, id, date }, 10).list;
      return { id };
    }),
  };
}
const board = () => screen.findByRole('region', { name: /everyone's top 10/i });
const nameBox = () => screen.findByRole('textbox', { name: /your name/i });

describe('SharedBoard', () => {
  beforeEach(() => window.localStorage.clear());

  it('G3: lists names with their results for the setup', async () => {
    const api = memoryBoard([row(1, 'Aki', 5, 42), row(2, 'Ben', 7)]);
    render(<SharedBoard api={api} setupKey="k" />);
    const items = within(await board()).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent(/Aki.*5 moves.*0:42/);
    expect(items[1]).toHaveTextContent(/Ben/);
    expect(api.list).toHaveBeenCalledWith('k');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('G3: shows nothing when there are no scores and nothing to enter', async () => {
    const { container } = render(<SharedBoard api={memoryBoard()} setupKey="k" />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it('G2: a top 10 win asks for a name, saves it trimmed, marks the row and remembers the name', async () => {
    const api = memoryBoard([row(1, 'Aki', 9)]);
    const { unmount } = render(<SharedBoard api={api} setupKey="k" result={{ moves: 5, seconds: 20 }} />);
    expect(await nameBox()).toHaveAttribute('maxLength', '10');
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
    await userEvent.type(await nameBox(), ' Code ');
    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(api.submit).toHaveBeenCalledExactlyOnceWith('k', { name: 'Code', moves: 5, seconds: 20 });
    const items = within(await board()).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent(/Code.*this game/);
    expect(items[1]).not.toHaveTextContent('this game');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    unmount();
    render(<SharedBoard api={api} setupKey="k" result={{ moves: 5, seconds: 20 }} />);
    expect(await nameBox()).toHaveValue('Code');
  });

  it('G2: a win outside the top 10 is not asked for a name', async () => {
    const full = Array.from({ length: 10 }, (_, i) => row(i, `P${i}`, 5));
    render(<SharedBoard api={memoryBoard(full)} setupKey="k" result={{ moves: 6, seconds: 1 }} />);
    expect(within(await board()).getAllByRole('listitem')).toHaveLength(10);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('G5: says so when the board cannot load', async () => {
    const api = { list: async () => { throw new Error('down'); } };
    render(<SharedBoard api={api} setupKey="k" />);
    expect(await screen.findByText(/can't load/i)).toBeInTheDocument();
  });

  it('G5: a failed save keeps the name and can be retried without saving twice', async () => {
    const api = memoryBoard();
    api.submit.mockRejectedValueOnce(new Error('down'));
    render(<SharedBoard api={api} setupKey="k" result={{ moves: 5, seconds: 20 }} />);
    await userEvent.type(await nameBox(), 'Code{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't save/i);
    expect(await nameBox()).toHaveValue('Code');
    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(await board()).toHaveTextContent('Code');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('G2: saving disables the button so a double click saves once', async () => {
    let finish;
    const api = { list: async () => [], submit: vi.fn(() => new Promise((r) => { finish = r; })) };
    render(<SharedBoard api={api} setupKey="k" result={{ moves: 5, seconds: 20 }} />);
    await userEvent.type(await nameBox(), 'Code');
    await userEvent.dblClick(screen.getByRole('button', { name: /save/i }));
    expect(screen.getByRole('button', { name: /sav/i })).toBeDisabled();
    expect(api.submit).toHaveBeenCalledTimes(1);
    await act(async () => finish({ id: 1 }));
  });

  it('G3: a slow answer for an old setup never replaces the current one', async () => {
    const waiting = {};
    const api = { list: (k) => new Promise((resolve, reject) => { waiting[k] = { resolve, reject }; }) };
    const { rerender } = render(<SharedBoard api={api} setupKey="one" />);
    rerender(<SharedBoard api={api} setupKey="two" />);
    rerender(<SharedBoard api={api} setupKey="three" />);
    await act(async () => waiting.three.resolve([row(3, 'New', 5)]));
    await act(async () => { waiting.one.resolve([row(1, 'Old', 5)]); waiting.two.reject(new Error('late')); });
    expect(await board()).toHaveTextContent('New');
    expect(screen.queryByText('Old')).not.toBeInTheDocument();
    expect(screen.queryByText(/can't load/i)).not.toBeInTheDocument();
  });
});
