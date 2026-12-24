import { describe, it, expect, beforeEach } from 'vitest';
import { createLocalGameLog } from './localGameLog.js';

const games = [{ setupKey: 'hira-romaji:a:rows', slips: 2, date: '2026-01-02T12:00:00.000Z' }];

describe('localGameLog (M6)', () => {
  beforeEach(() => window.localStorage.clear());

  it('a new log reads what an earlier one saved, under its own name', () => {
    expect(createLocalGameLog().load()).toEqual([]);
    createLocalGameLog().save(games);
    expect(createLocalGameLog().load()).toEqual(games);
    expect(window.localStorage.key(0)).toMatch(/^kana-match:/);
  });

  it('M2: leaves out games logged under the older, milder rule', () => {
    window.localStorage.setItem('kana-match:games:v1', JSON.stringify(games));
    expect(createLocalGameLog().load()).toEqual([]);
  });

  it.each([
    ['broken JSON', '{oops'],
    ['not a list', '{"slips":5}'],
    ['bad entries', JSON.stringify([null, { ...games[0], slips: -1 }, { ...games[0], slips: '2' }, { ...games[0], setupKey: 'nonsense' }, { ...games[0], setupKey: 5 }, { ...games[0], setupKey: 'other:a:rows' }, { ...games[0], setupKey: 'hira-romaji:zz:rows' }, { ...games[0], date: 'never' }])],
  ])('%s loads as no games', (_, raw) => {
    createLocalGameLog().save(games);
    window.localStorage.setItem(window.localStorage.key(0), raw);
    expect(createLocalGameLog().load()).toEqual([]);
  });

  it('blocked storage never throws', () => {
    const log = createLocalGameLog(() => { throw new Error('SecurityError'); });
    expect(log.load()).toEqual([]);
    expect(() => log.save(games)).not.toThrow();
  });
});
