import { test, expect } from '@playwright/test';

const SEED = 1;
const ROWS_A_KA = ['a', 'i', 'u', 'e', 'o', 'ka', 'ki', 'ku', 'ke', 'ko'];

const T0 = Date.parse('2026-01-02T12:00:00Z');

// The timer and score dates are on screen, so screenshots need a fixed clock.
test.beforeEach(({ page }) => page.clock.setFixedTime(T0));

async function ready(page) {
  await page.evaluate(() => document.fonts.ready);
}

test('setup screen', async ({ page }) => {
  await page.goto(`./?seed=${SEED}`);
  await expect(page.getByRole('radio', { name: /hiragana ↔ romaji/i })).toBeChecked();
  await ready(page);
  await expect(page).toHaveScreenshot('01-setup.png', { fullPage: true });
});

test('play a seeded hiragana-romaji game to a win', async ({ page }) => {
  await page.goto(`./?seed=${SEED}`);
  await page.getByRole('button', { name: /start/i }).click();

  const down = page.getByRole('button', { name: /face-down card/i });
  await expect(down).toHaveCount(20);
  await ready(page);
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
  await expect(page).toHaveScreenshot('03-mid-game.png', { fullPage: true });
  await page.getByTestId('card-ka-romaji').click();

  for (const r of ROWS_A_KA.filter((r) => r !== 'a' && r !== 'ka')) {
    await page.getByTestId(`card-${r}-hiragana`).click();
    await page.getByTestId(`card-${r}-romaji`).click();
  }
  await expect(page.getByRole('heading', { name: /やった/ })).toBeVisible();
  await expect(page.getByText('All pairs in 11 moves.')).toBeVisible();
  await expect(page).toHaveScreenshot('04-win.png');

  await page.getByRole('button', { name: /play again/i }).click();
  await expect(down).toHaveCount(20);
});

test('katakana-hiragana mode', async ({ page }) => {
  await page.goto(`./?seed=${SEED}`);
  await page.getByRole('radio', { name: /hiragana ↔ katakana/i }).check();
  await page.getByRole('button', { name: /start/i }).click();
  await page.getByTestId('card-ki-hiragana').click();
  await page.getByTestId('card-ki-katakana').click();
  await expect(page.getByRole('button', { name: 'matched katakana キ (ki)' })).toBeDisabled();
  await page.getByTestId('card-u-katakana').click();
  await ready(page);
  await expect(page).toHaveScreenshot('05-hira-kata.png', { fullPage: true });
});

test('D2a: a single row is two lines that never wrap', async ({ page }) => {
  await page.goto(`./?seed=${SEED}`);
  await page.getByRole('checkbox', { name: /^ka row/ }).uncheck();
  await page.getByRole('button', { name: /start/i }).click();
  await ready(page);

  for (const width of [320, page.viewportSize().width]) {
    await page.setViewportSize({ ...page.viewportSize(), width });
    const tops = await page.getByRole('button', { name: /face-down card/i })
      .evaluateAll((cards) => cards.map((c) => Math.round(c.getBoundingClientRect().top)));
    expect(tops).toHaveLength(10);
    expect(new Set(tops).size).toBe(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }

  await page.getByTestId('card-a-hiragana').click();
  await page.getByTestId('card-a-romaji').click();
  await page.getByTestId('card-i-hiragana').click();
  await expect(page).toHaveScreenshot('06-single-row.png', { fullPage: true });
});

test('keyboard play', async ({ page }) => {
  await page.goto(`./?seed=${SEED}`);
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
  await page.goto(`./?seed=${SEED}`);
  await ready(page);
  expect(assets.length).toBeGreaterThan(0);
  for (const url of assets) expect(url.startsWith(baseURL)).toBe(true);
});

test('F1-F5: best games show on the win banner and setup, and survive a reload', async ({ page }) => {
  await page.goto(`./?seed=${SEED}`);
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
  await expect(best.getByRole('listitem')).toContainText([/5 moves.*1:10/, /6 moves.*0:25/, /6 moves.*0:42/]);
  await expect(best.getByRole('listitem').nth(1)).toContainText('this game');
  await ready(page);
  await expect(page).toHaveScreenshot('07-win-best-games.png');

  await page.reload();
  await expect(best).toHaveCount(0); // default setup (a + ka) has no games yet
  await page.getByRole('checkbox', { name: /^ka row/ }).uncheck();
  await expect(best.getByRole('listitem')).toHaveCount(3);
  await ready(page);
  await expect(page).toHaveScreenshot('08-setup-best-games.png', { fullPage: true });
});
