// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

const sql = readFileSync(new URL('./shared-scores.sql', import.meta.url), 'utf8');
const good = { setup_key: 'hira-romaji:a,ka', name: 'たろう', moves: 12, seconds: 42 };
let db;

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
  await db.exec(sql);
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
    ['too few moves', { moves: 2 }],
    ['silly moves', { moves: 10000 }],
    ['negative time', { seconds: -1 }],
    ['a time over a day', { seconds: 86401 }],
    ['unknown mode', { setup_key: 'nope:a' }],
    ['unknown row', { setup_key: 'hira-romaji:zz' }],
    ['no rows', { setup_key: 'hira-romaji:' }],
  ])('G4: rejects %s', async (_, bad) => {
    await expect(insert({ ...good, ...bad })).rejects.toThrow(/check constraint/);
  });

  it.each(['hira-romaji:a', 'kata-romaji:wa', 'hira-kata:a,ka,sa,ta,na,ha,ma,ya,ra,wa'])(
    'G4: accepts setup %s', async (setup_key) => {
      await expect(insert({ ...good, setup_key })).resolves.toBeTruthy();
    });
});
