import { test, expect } from '@playwright/test';
import { pointsFor } from '../src/scores/points.js';

const SEED = 1;
const ROWS_A_KA = ['a', 'i', 'u', 'e', 'o', 'ka', 'ki', 'ku', 'ke', 'ko'];

const T0 = Date.parse('2026-01-02T12:00:00Z');

// The timer and score dates are on screen, so screenshots need a fixed clock.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(T0);
  await fakeSharedBoard(page);
});

// Stands in for the shared scores service. Starts empty, so other tests look the same as without it.
async function fakeSharedBoard(page, rows = [], { down = false } = {}) {
  await page.unrouteAll();
  await page.route('https://scores.test/**', async (route) => {
    if (down) return route.abort();
    const request = route.request();
    if (request.method() === 'POST') {
      const id = rows.length + 1;
      rows.push({ id, created_at: new Date(T0).toISOString(), ...request.postDataJSON() });
      return route.fulfill({ status: 201, json: [{ id }], headers: { 'access-control-allow-origin': '*' } });
    }
    const json = rows.map((r) => ({ ...r, points: pointsFor({ ...r, setupKey: r.setup_key }) }))
      .sort((a, b) => b.points - a.points || a.id - b.id)
      .slice(0, Number(new URL(request.url()).searchParams.get('limit')));
    return route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
  });
}

// The app opens on the splash screen (I1).
const pressPlay = (page) => page.getByRole('button', { name: /^play/i }).click();
// Without the motion of the deal (N6): only the tests about it turn that back on.
async function openSetup(page, { reducedMotion = 'reduce' } = {}) {
  await page.emulateMedia({ reducedMotion });
  await page.goto(`./?seed=${SEED}`);
  await pressPlay(page);
}

async function ready(page) {
  await page.evaluate(() => document.fonts.ready);
}

// Full-page shots keep sticky parts where the scroll left them, so put each at its resting place first.
const scrollTo = (page, edge) => page.evaluate(
  (e) => window.scrollTo(0, e === 'bottom' ? document.documentElement.scrollHeight : 0), edge);

test('setup screen', async ({ page }) => {
  await openSetup(page);
  await expect(page.getByRole('radio', { name: /hiragana ↔ romaji/i })).toBeChecked();
  await ready(page);
  await scrollTo(page, 'bottom');
  await expect(page).toHaveScreenshot('01-setup.png', { fullPage: true });
});

test('play a seeded hiragana-romaji game to a win', async ({ page }) => {
  await openSetup(page);
  await page.getByRole('button', { name: /start/i }).click();

  const down = page.getByRole('button', { name: /face-down card/i });
  await expect(down).toHaveCount(20);
  await ready(page);
  await scrollTo(page, 'top');
  await expect(page).toHaveScreenshot('02-board.png', { fullPage: true });

  // Mismatch: both flip back
  await page.getByTestId('card-a-hiragana').click();
  await page.getByTestId('card-i-romaji').click();
  await expect(page.getByText('Moves: 1')).toBeVisible();
  await expect(down).toHaveCount(20);

  // One match plus one card face up
  await page.getByTestId('card-a-hiragana').click();
  await page.getByTestId('card-a-romaji').click();
  await page.getByTestId('card-ka-hiragana').click();
  await expect(page.getByText('Pairs: 1 / 10')).toBeVisible();
  await scrollTo(page, 'top');
  await expect(page).toHaveScreenshot('03-mid-game.png', { fullPage: true });
  await page.getByTestId('card-ka-romaji').click();

  for (const r of ROWS_A_KA.filter((r) => r !== 'a' && r !== 'ka')) {
    await page.getByTestId(`card-${r}-hiragana`).click();
    await page.getByTestId(`card-${r}-romaji`).click();
  }
  await expect(page.getByRole('heading', { name: /やった/ })).toBeVisible();
  await expect(page.getByText('All pairs in 11 moves, 3 under par (14).')).toBeVisible();
  const covered = await page.getByTestId('side').evaluateAll((sides) => sides.map((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return document.elementFromPoint(x + width / 2, y + height / 2).closest('.win') !== null;
  }));
  expect(covered).toEqual([true, true]); // the banner lies over the sticky side names
  await expect(page).toHaveScreenshot('04-win.png');

  await page.getByRole('button', { name: /play again/i }).click();
  await expect(down).toHaveCount(20);
});

test('katakana-hiragana mode', async ({ page }) => {
  await openSetup(page);
  await page.getByRole('radio', { name: /hiragana ↔ katakana/i }).check();
  await page.getByRole('button', { name: /start/i }).click();
  await page.getByTestId('card-ki-hiragana').click();
  await page.getByTestId('card-ki-katakana').click();
  await expect(page.getByRole('button', { name: 'matched katakana キ (ki)' })).toBeDisabled();
  await page.getByTestId('card-u-katakana').click();
  await ready(page);
  await expect(page).toHaveScreenshot('05-hira-kata.png', { fullPage: true });
});

test('D2a: a single row is one line on a wide screen, two on a narrow one, and never wraps', async ({ page }) => {
  await openSetup(page);
  await page.getByRole('checkbox', { name: /^ka row/ }).uncheck();
  await page.getByRole('button', { name: /start/i }).click();
  await ready(page);

  for (const width of [320, page.viewportSize().width]) {
    await page.setViewportSize({ ...page.viewportSize(), width });
    await page.mouse.move(0, 0); // a hovered card lifts a little
    const tops = await page.getByRole('button', { name: /face-down card/i })
      .evaluateAll((cards) => cards.map((c) => Math.round(c.getBoundingClientRect().top)));
    expect(tops).toHaveLength(10);
    expect(new Set(tops).size).toBe(width > 720 ? 1 : 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }

  await page.getByTestId('card-a-hiragana').click();
  await page.getByTestId('card-a-romaji').click();
  await page.getByTestId('card-i-hiragana').click();
  await expect(page).toHaveScreenshot('06-single-row.png', { fullPage: true });
});

// Text that is cut off or spills out of its own cell or card.
const spills = (page, selector) => page.locator(selector).evaluateAll((els) => els
  .filter((el) => {
    const box = el.parentElement.closest('.card, .chart__cell').getBoundingClientRect();
    const own = el.getBoundingClientRect();
    return own.left < box.left - 1 || own.right > box.right + 1;
  }).map((el) => el.textContent));

test('H1/H6: the setup screen is the whole kana chart', async ({ page }) => {
  await openSetup(page);
  await page.getByRole('radio', { name: /katakana ↔ romaji/i }).check();
  await expect(page.getByRole('checkbox', { name: / row$/ })).toHaveCount(33);
  await ready(page);
  await scrollTo(page, 'bottom');
  await expect(page).toHaveScreenshot('12-setup-katakana-chart.png', { fullPage: true });
  await page.setViewportSize({ ...page.viewportSize(), width: 320 });
  expect(await spills(page, '.chart__kana, .chart__match')).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('H6a: one tap picks a whole section, another picks everything', async ({ page }) => {
  await openSetup(page);
  await page.getByRole('checkbox', { name: 'All Dakuten and handakuten' }).check();
  await ready(page);
  await scrollTo(page, 'bottom');
  await expect(page).toHaveScreenshot('14-setup-section-picked.png', { fullPage: true });
  await page.getByRole('checkbox', { name: 'All rows' }).click();
  await page.getByRole('button', { name: /start/i }).click();
  await expect(page.getByText('Pairs: 0 / 104')).toBeVisible();
});

test('D2a/H4: rows of any length stay labelled lines, and shared readings are interchangeable', async ({ page }) => {
  await openSetup(page);
  for (const row of ['a', 'ka']) await page.getByRole('checkbox', { name: `${row} row`, exact: true }).uncheck();
  for (const row of ['ya', 'wa', 'za', 'da', 'kya']) await page.getByRole('checkbox', { name: `${row} row`, exact: true }).check();
  await page.getByRole('button', { name: /start/i }).click();

  // じ takes the "ji" card of ぢ, which leaves the other "ji" for ぢ.
  await page.getByTestId('card-ji-hiragana').click();
  await page.getByTestId('card-di-romaji').click();
  await page.getByTestId('card-di-hiragana').click();
  await page.getByTestId('card-ji-romaji').click();
  await expect(page.getByText('Pairs: 2 / 19')).toBeVisible();
  for (const id of ['ya', 'yu', 'wo', 'n', 'kya', 'kyu']) {
    await page.getByTestId(`card-${id}-hiragana`).click();
    await page.getByTestId(`card-${id}-romaji`).click();
  }
  await page.getByTestId('card-kyo-hiragana').click();
  await ready(page);
  await scrollTo(page, 'top');
  await expect(page).toHaveScreenshot('13-board-rows.png', { fullPage: true });
  await page.setViewportSize({ ...page.viewportSize(), width: 320 });
  expect(await spills(page, '.card__glyph')).toEqual([]);
});

test('C5a/D2d: after a flip, its own side is dimmed and tapping it is free', async ({ page }) => {
  await openSetup(page);
  await page.getByRole('button', { name: /start/i }).click();
  await page.getByTestId('card-a-hiragana').click();
  await expect(page.getByTestId('card-i-hiragana')).toBeDisabled();
  await page.getByTestId('card-i-hiragana').click({ force: true });
  await expect(page.getByText('Moves: 0')).toBeVisible();
  await ready(page);
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot('18-find-the-match.png', { fullPage: true });
});

test('D2b: a full shuffle fills one grid that fits every screen', async ({ page }) => {
  await openSetup(page);
  await page.getByRole('radio', { name: 'Whole board' }).check();
  await page.getByRole('button', { name: /start/i }).click();
  const cards = page.getByRole('group', { name: 'all cards' }).getByRole('button');
  await expect(cards).toHaveCount(20);
  await page.mouse.move(0, 0);
  const tops = await cards.evaluateAll((els) => els.map((c) => Math.round(c.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(page.viewportSize().width > 720 ? 2 : 4);

  for (const id of ['a', 'ki', 'ku']) {
    await page.getByTestId(`card-${id}-hiragana`).click();
    await page.getByTestId(`card-${id}-romaji`).click();
  }
  await page.getByTestId('card-e-hiragana').click();
  await ready(page);
  await scrollTo(page, 'top');
  await expect(page).toHaveScreenshot('17-board-full-shuffle.png', { fullPage: true });
  await page.setViewportSize({ ...page.viewportSize(), width: 320 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('keyboard play', async ({ page }) => {
  await openSetup(page);
  await page.getByRole('button', { name: /start/i }).click();
  await page.getByTestId('card-o-hiragana').focus();
  await page.keyboard.press('Enter');
  await page.getByTestId('card-o-romaji').focus();
  await page.keyboard.press('Space');
  await expect(page.getByText('Pairs: 1 / 10')).toBeVisible();
});

test('loads every asset from under the GitHub Pages base path', async ({ page, baseURL }) => {
  const assets = [];
  page.on('request', (req) => {
    if (['script', 'stylesheet', 'font'].includes(req.resourceType())) assets.push(req.url());
  });
  await openSetup(page);
  await ready(page);
  expect(assets.length).toBeGreaterThan(0);
  for (const url of assets) expect(url.startsWith(baseURL)).toBe(true);
});

test('F1-F5: best games show on the win banner and setup, and survive a reload', async ({ page }) => {
  await openSetup(page);
  await page.getByRole('checkbox', { name: /^ka row/ }).uncheck();
  await page.getByRole('button', { name: /start/i }).click();

  const best = page.getByRole('region', { name: /best games/i });
  const playToWin = async ({ mistakes, seconds }) => {
    await page.clock.setFixedTime(T0);
    for (let i = 1; i <= mistakes; i++) {
      await page.getByTestId('card-a-hiragana').click();
      await page.getByTestId('card-i-romaji').click();
      await expect(page.getByText(`Moves: ${i}`)).toBeVisible();
      await expect(page.getByRole('button', { name: /face-down card/i })).toHaveCount(10);
    }
    for (const r of ['a', 'i', 'u', 'e', 'o']) {
      await page.getByTestId(`card-${r}-hiragana`).click();
      await page.clock.setFixedTime(T0 + seconds * 1000);
      await page.getByTestId(`card-${r}-romaji`).click();
    }
  };

  await playToWin({ mistakes: 0, seconds: 70 });
  await page.getByRole('button', { name: /play again/i }).click();
  await playToWin({ mistakes: 1, seconds: 42 });
  await page.getByRole('button', { name: /play again/i }).click();
  await playToWin({ mistakes: 1, seconds: 25 });
  await expect(best.getByRole('listitem')).toContainText([/465 points/, /448 points/, /430 points/]);
  await expect(best.getByRole('listitem').nth(0)).toContainText('this game');
  await ready(page);
  await expect(page).toHaveScreenshot('07-win-best-games.png');

  await page.reload();
  await pressPlay(page);
  await expect(best.getByRole('listitem')).toHaveCount(3);
  await ready(page);
  await scrollTo(page, 'bottom');
  await expect(page).toHaveScreenshot('08-setup-best-games.png', { fullPage: true });
});

async function winRowA(page) {
  await page.getByRole('checkbox', { name: /^ka row/ }).uncheck();
  await page.getByRole('button', { name: /start/i }).click();
  for (const r of ['a', 'i', 'u', 'e', 'o']) {
    await page.getByTestId(`card-${r}-hiragana`).click();
    await page.getByTestId(`card-${r}-romaji`).click();
  }
}

test('G1-G3: I enter my name on the shared board and see it among everyone', async ({ page }) => {
  const names = ['Aki', 'Benjamin99', 'さくら', 'Dee', 'Eli', 'Fay', 'Gus', 'Hana', 'WWWWWWWWWW', 'Jo'];
  await fakeSharedBoard(page, names.map((name, i) => (
    { id: i + 1, setup_key: 'hira-romaji:a:rows', name, moves: 6 + i, seconds: 31 + i * 9, created_at: new Date(T0).toISOString() })));
  await openSetup(page);
  await winRowA(page);

  await page.getByRole('textbox', { name: /your name/i }).fill('Code');
  await ready(page);
  await expect(page).toHaveScreenshot('09-win-enter-name.png');
  await page.getByRole('button', { name: 'Save' }).click();

  const board = page.getByRole('region', { name: /everyone's top 10/i });
  await expect(board.getByRole('listitem')).toHaveCount(10);
  await expect(board.getByRole('listitem').first()).toContainText(/Code.*500 points.*this game/);
  await expect(board).not.toContainText('Jo');
  await expect(page).toHaveScreenshot('10-win-shared-board.png');
  // The banner can be taller than a phone: everything must be reachable by scrolling.
  await page.getByRole('region', { name: /best games/i }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('region', { name: /best games/i })).toBeInViewport();
  expect(await page.evaluate(() => {
    const win = document.querySelector('.win');
    return win.scrollWidth <= win.clientWidth;
  })).toBe(true);

  await page.getByRole('button', { name: /change setup/i }).click();
  await expect(board.getByRole('listitem').first()).toContainText('Code');
  await scrollTo(page, 'bottom');
  await expect(page).toHaveScreenshot('11-setup-shared-board.png', { fullPage: true });
});

test('G5: with the service down, I can still play, win and keep my own scores', async ({ page }) => {
  await fakeSharedBoard(page, [], { down: true });
  await openSetup(page);
  await winRowA(page);
  await expect(page.getByText(/can't load everyone's scores/i)).toBeVisible();
  await expect(page.getByRole('region', { name: /best games/i })).toContainText('500 points');
});

const topRows = [
  ['hira-romaji:a,ka:rows', [['Aki', 11, 38], ['さくら', 12, 41], ['Benjamin99', 12, 55], ['Fourth', 20, 90]]],
  ['kata-romaji:sa', [['Hana', 6, 21], ['Jo', 7, 25]]],
  ['hira-kata:a,ka,sa,ta,na,ha:all', [['WWWWWWWWWW', 48, 230], ['Slowpoke', 900, 4000]]],
].flatMap(([setup_key, games]) => games.map(([name, moves, seconds]) => ({ setup_key, name, moves, seconds })))
  .map((row, i) => ({ id: i + 1, created_at: new Date(T0).toISOString(), ...row }));

test('I1-I4: the splash rolls the top scores of all setups, then Play opens the setup screen', async ({ page }) => {
  await fakeSharedBoard(page, topRows);
  await page.goto(`./?seed=${SEED}`);
  const top = page.getByRole('region', { name: /top scores/i });
  await expect(top.getByRole('listitem')).toHaveCount(8); // the loop's second copy is hidden from screen readers
  await expect(top.getByRole('listitem').first()).toContainText('WWWWWWWWWW 5,590 points');

  const y = () => top.getByText('Aki').first().evaluate((el) => el.getBoundingClientRect().top);
  await page.mouse.move(0, 0);
  const before = await y();
  await expect.poll(y).toBeLessThan(before - 5);
  await top.hover();
  const paused = await y();
  await page.waitForTimeout(300);
  expect(await y()).toBe(paused);

  // After the motion checks: taking it restarts the animation from script, which overrides the CSS pause.
  await ready(page);
  await expect(page).toHaveScreenshot('15-splash.png');

  await page.setViewportSize({ ...page.viewportSize(), width: 320 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole('button', { name: /^play/i })).toBeInViewport({ ratio: 1 });
  await pressPlay(page);
  await expect(page.getByRole('radio', { name: /hiragana ↔ romaji/i })).toBeChecked();
});

test('I2: with reduced motion the scores stand still and scroll by hand', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fakeSharedBoard(page, topRows);
  await page.goto(`./?seed=${SEED}`);
  const top = page.getByRole('region', { name: /top scores/i });
  await expect(top.getByText('Aki').filter({ visible: true })).toHaveCount(1);
  await page.setViewportSize({ ...page.viewportSize(), height: 500 });
  const roll = page.locator('.roll');
  expect(await roll.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await roll.evaluate((el) => el.scrollTo(0, 50));
  expect(await roll.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});

test('I5: the splash without scores, and with the service down', async ({ page }) => {
  await page.goto(`./?seed=${SEED}`);
  await expect(page.getByText(/no scores yet/i)).toBeVisible();
  await ready(page);
  await expect(page).toHaveScreenshot('16-splash-empty.png');

  await fakeSharedBoard(page, [], { down: true });
  await page.reload();
  await expect(page.getByText(/can't load the top scores/i)).toBeVisible();
  await pressPlay(page);
  await expect(page.getByRole('button', { name: /start/i })).toBeVisible();
});

test('M1-M4: the dial drops live on an avoidable miss, and the win banner explains it', async ({ page }) => {
  await openSetup(page);
  await page.getByRole('button', { name: /start/i }).click();
  const dial = page.getByRole('meter', { name: 'Perfection' });
  const down = page.getByRole('button', { name: /face-down card/i });
  const miss = async (kana, answer) => {
    await page.getByTestId(`card-${kana}-hiragana`).click();
    await page.getByTestId(`card-${answer}-romaji`).click();
    await expect(down).toHaveCount(20);
  };
  await miss('a', 'i');
  await expect(dial).toHaveAttribute('aria-valuenow', '100'); // bad luck: neither card was known
  await miss('i', 'u'); // the "i" card was already seen
  await miss('u', 'a');
  await expect(dial).toHaveAttribute('aria-valuenow', '83');
  await expect(page.getByTestId('par')).toHaveText('Par 14: 2 over');
  await ready(page);
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot('19-live-dial.png', { fullPage: true });

  for (const r of ROWS_A_KA) {
    await page.getByTestId(`card-${r}-hiragana`).click();
    await page.getByTestId(`card-${r}-romaji`).click();
  }
  await expect(page.getByText('2 avoidable misses: a card you had seen gave them away.')).toBeVisible();
  await expect(dial).toHaveAttribute('aria-valuenow', '83');
});

test('M6-M8: my memory over past games shows on the win banner and on setup', async ({ page }) => {
  await page.addInitScript((games) => {
    localStorage.setItem('kana-match:games:v1', JSON.stringify(games));
  }, [5, 4, 5, 3, 3, 2, 3, 1, 1].map((slips) => ({ setupKey: 'hira-romaji:a:rows', slips, date: new Date(T0).toISOString() })));
  await openSetup(page);
  const memory = page.getByRole('region', { name: 'Your memory' });
  await expect(memory).toHaveCount(0); // two rows are picked: a bigger board than those games
  await winRowA(page);
  await expect(memory).toContainText('Your memory is improving: 56% → 80%');
  await ready(page);
  await memory.scrollIntoViewIfNeeded();
  await expect(page).toHaveScreenshot('20-win-memory.png');

  await page.getByRole('button', { name: /change setup/i }).click();
  await expect(memory).toBeVisible();
  await scrollTo(page, 'bottom');
  await expect(page).toHaveScreenshot('21-setup-memory.png', { fullPage: true });
  await page.setViewportSize({ ...page.viewportSize(), width: 320 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

// Holds every sliding card at one moment, so a picture of moving cards is the same each time.
const freezeAt = (page, ms) => page.evaluate((t) => document.querySelectorAll('.card').forEach((card) => {
  for (const a of card.getAnimations()) { a.pause(); a.currentTime = t; }
}), ms);
const releaseAll = (page) => page.evaluate(() => document.querySelectorAll('.card').forEach((card) => {
  for (const a of card.getAnimations()) a.play();
}));

test('N1-N5: cards are dealt from the deck and go back to it after a win', async ({ page }) => {
  const game = page.getByTestId('game');
  await openSetup(page, { reducedMotion: 'no-preference' });
  await ready(page);
  await page.getByRole('checkbox', { name: /^ka row/ }).uncheck();
  // Wait inside the page: the deal is over in about a second, too short to catch from here for sure.
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function held(...args) {
      const a = animate.apply(this, args);
      a.pause();
      return a;
    };
  });
  await page.getByRole('button', { name: /start/i }).click();
  await expect(game).toHaveAttribute('data-phase', 'deal');
  await page.mouse.move(0, 0);

  // Before the first card leaves, all of them are one pile at the bottom middle of the screen.
  await freezeAt(page, 0);
  const middles = () => page.locator('.card').evaluateAll((cards) => cards.map((c) => {
    const { x, y, width, height } = c.getBoundingClientRect();
    return [Math.round(x + width / 2), Math.round(y + height / 2)];
  }));
  const deck = await middles();
  const { width, height } = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  for (const [x, y] of deck) {
    expect(Math.abs(x - width / 2)).toBeLessThanOrEqual(1);
    expect(y).toBeGreaterThan(height / 2);
    expect(y).toBeLessThan(height);
  }
  await freezeAt(page, 420);
  await expect(page).toHaveScreenshot('22-deal.png', { animations: 'allow' });
  await releaseAll(page);
  await expect(game).toHaveAttribute('data-phase', 'play');
  await expect(page.getByText('Time: 0:00')).toBeVisible();

  for (const r of ['a', 'i', 'u', 'e', 'o']) {
    await page.getByTestId(`card-${r}-hiragana`).click();
    await page.getByTestId(`card-${r}-romaji`).click();
  }
  await expect(game).toHaveAttribute('data-phase', 'collect');
  await page.mouse.move(0, 0);
  await freezeAt(page, 500);
  await expect(page).toHaveScreenshot('23-collect.png', { animations: 'allow' });
  await releaseAll(page);
  await expect(page.getByRole('dialog')).toBeVisible();

  await page.getByRole('button', { name: /play again/i }).click();
  await expect(game).toHaveAttribute('data-phase', 'deal');
  await page.keyboard.press('Shift'); // any key skips the deal
  await expect(game).toHaveAttribute('data-phase', 'play');
});

test('N3: even the whole chart is dealt quickly, and never makes the page wider', async ({ page }) => {
  await openSetup(page, { reducedMotion: 'no-preference' });
  await page.getByRole('checkbox', { name: 'All rows' }).click();
  await page.getByRole('button', { name: /start/i }).click();
  await expect(page.getByTestId('game')).toHaveAttribute('data-phase', 'deal');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByTestId('game')).toHaveAttribute('data-phase', 'play', { timeout: 3000 });
  expect(await page.locator('.card').evaluateAll((cards) => cards.flatMap((c) => c.getAnimations()).length)).toBe(0);
});
