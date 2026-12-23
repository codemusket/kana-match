// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { ROWS } from '../src/kana/index.js';
import { rowsFor } from '../src/game/deck.js';
import { pointsFor } from '../src/scores/points.js';

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const good = { setup_key: 'hira-romaji:a,ka', name: 'たろう', moves: 12, seconds: 42 };
const old = { ...good, name: 'before' };
let db;
let kept;

const insert = (row) => {
  const cols = Object.keys(row);
  return db.query(
    `insert into public.scores (${cols}) values (${cols.map((_, i) => `$${i + 1}`)}) returning id`, Object.values(row));
};

// The browser role, as Supabase sets it up, including the broad default grants older projects have.
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;`);
  await db.exec(read('./shared-scores.sql'));
  await insert(old);
  await db.exec(read('./shared-scores-2-chart-rows.sql'));
  await db.exec(read('./shared-scores-3-shuffle.sql'));
  await db.exec(read('./shared-scores-4-points.sql'));
  kept = (await db.query('select setup_key, name, moves, seconds, points from public.scores')).rows;
}, 30000);

beforeEach(() => db.exec('reset role; delete from public.scores; set role anon;'));

describe('shared-scores.sql', () => {
  it('G7: a browser can add a score and read it back', async () => {
    await insert(good);
    const { rows } = await db.query('select setup_key, name, moves, seconds, created_at from public.scores');
    expect(rows).toEqual([{ ...good, created_at: expect.any(Date) }]);
  });

  it.each([
    ['edit', "update public.scores set moves = 1"],
    ['delete', 'delete from public.scores'],
    ['truncate', 'truncate public.scores'],
    ['forge a date', "insert into public.scores (setup_key, name, moves, seconds, created_at) values ('hira-romaji:a', 'x', 9, 9, '2001-01-01')"],
  ])('G7: a browser cannot %s', async (_, statement) => {
    await insert(good);
    await expect(db.query(statement)).rejects.toThrow(/permission denied/);
  });

  it.each([
    ['empty name', { name: '' }],
    ['blank name', { name: '   ' }],
    ['untrimmed name', { name: ' bob' }],
    ['long name', { name: 'x'.repeat(11) }],
    ['control characters', { name: 'a\nb' }],
    ['too few moves', { moves: 1 }],
    ['silly moves', { moves: 10000 }],
    ['negative time', { seconds: -1 }],
    ['a time over a day', { seconds: 86401 }],
    ['unknown mode', { setup_key: 'nope:a' }],
    ['unknown row', { setup_key: 'hira-romaji:zz' }],
    ['unknown shuffle', { setup_key: 'hira-romaji:a:zz' }],
    ['an empty shuffle', { setup_key: 'hira-romaji:a:' }],
    ['no rows', { setup_key: 'hira-romaji:' }],
  ])('G4: rejects %s', async (_, bad) => {
    await expect(insert({ ...good, ...bad })).rejects.toThrow(/check constraint/);
  });

  it('F1: the updates keep the scores already on the board', () => {
    expect(kept).toEqual([{ ...old, points: 500 - 2 * 10 - 42 }]); // 10 pairs in chart order, 2 misses
  });

  it('H1: accepts every row of the chart, alone and all together', async () => {
    for (const key of [...ROWS, ROWS.join()]) {
      await expect(insert({ ...good, setup_key: `kata-romaji:${key}` })).resolves.toBeTruthy();
    }
  });

  it.each(['rows', 'all'])('B4: accepts the %s shuffle, with one row and with the whole chart', async (order) => {
    for (const rows of ['a', ROWS.join()]) {
      await expect(insert({ ...good, setup_key: `kata-romaji:${rows}:${order}` })).resolves.toBeTruthy();
    }
  });

  it('P1-P3: the database gives the same points as the game, for every mode, row, shuffle and pace', async () => {
    const games = ['hira-romaji', 'kata-romaji', 'hira-kata'].flatMap((mode) => {
      const rows = rowsFor(mode, ROWS);
      return [...rows, rows.join()].flatMap((list) => ['', ':rows', ':all'].flatMap((order) => (
        [[2, 0], [4, 7], [40, 95], [9999, 86400]].map(([moves, seconds]) => ({ setupKey: `${mode}:${list}${order}`, moves, seconds })))));
    });
    const { rows } = await db.query(
      'select public.score_points(k, m, s) as points from unnest($1::text[], $2::int[], $3::int[]) with ordinality as t(k, m, s, i) order by i',
      [games.map((g) => g.setupKey), games.map((g) => g.moves), games.map((g) => g.seconds)]);
    expect(rows.map((r) => r.points)).toEqual(games.map(pointsFor));
  });

  it('P3: a forged setup that repeats a row, or has no such kana, earns nothing extra', async () => {
    const points = async (key) => (await db.query('select public.score_points($1, 5, 0) as p', [key])).rows[0].p;
    expect(await points('hira-romaji:a,a,a:rows')).toBe(500);
    expect(await points('hira-romaji:a,fa:rows')).toBe(500);
  });

  it('G7: a browser cannot set its own points', async () => {
    await expect(db.query("insert into public.scores (setup_key, name, moves, seconds, points) values ('hira-romaji:a:rows', 'x', 9, 9, 99999)"))
      .rejects.toThrow();
  });

  it('H5: accepts a perfect game of the smallest row (2 pairs)', async () => {
    await expect(insert({ ...good, setup_key: 'kata-romaji:ti', moves: 2 })).resolves.toBeTruthy();
  });

  it.each(['hira-romaji:a', 'kata-romaji:wa', 'hira-kata:a,ka,sa,ta,na,ha,ma,ya,ra,wa'])(
    'G4: accepts setup %s', async (setup_key) => {
      await expect(insert({ ...good, setup_key })).resolves.toBeTruthy();
    });
});
