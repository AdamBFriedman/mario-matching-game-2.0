import { expect, test } from '@playwright/test';

async function cardPairs(page) {
  const images = await page.locator('.card .back').evaluateAll((backs) =>
    backs.map((back) => back.style.backgroundImage)
  );
  const pairs = new Map();
  images.forEach((image, index) => {
    if (!pairs.has(image)) pairs.set(image, []);
    pairs.get(image).push(index);
  });
  return [...pairs.values()];
}

async function winGame(page) {
  const pairs = await cardPairs(page);
  const cards = page.locator('.card');
  for (const pair of pairs) {
    await cards.nth(pair[0]).click();
    await cards.nth(pair[1]).click();
    await page.clock.runFor(1200);
  }
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
});

test('cards match, mismatches reset, and restart cancels pending guesses', async ({ page }) => {
  const cards = page.locator('.card');
  const pairs = await cardPairs(page);
  expect(pairs).toHaveLength(12);
  expect(pairs.every((pair) => pair.length === 2)).toBe(true);

  await cards.nth(pairs[0][0]).click();
  await cards.nth(pairs[1][0]).click();
  await cards.nth(pairs[2][0]).click();
  await expect(page.locator('.card.selected')).toHaveCount(2);
  await page.clock.runFor(1200);
  await expect(page.getByText('Guess Count: 1')).toBeVisible();
  await expect(page.locator('.card.selected')).toHaveCount(0);

  await cards.nth(pairs[0][0]).click();
  await cards.nth(pairs[0][1]).click();
  await page.clock.runFor(1200);
  await expect(page.locator('.card.match')).toHaveCount(2);
  await expect(page.getByText('Guess Count: 2')).toBeVisible();
  await expect(cards.nth(pairs[0][0])).toBeDisabled();

  await page.getByLabel('Choose a background:').selectOption('oneOne');
  await cards.nth(pairs[1][0]).click();
  await cards.nth(pairs[1][1]).click();
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await page.clock.runFor(1200);
  await expect(page.getByText('Guess Count: 0')).toBeVisible();
  await expect(page.locator('.card.match')).toHaveCount(0);
  await expect(page.getByLabel('Choose a background:')).toHaveValue('oneOne');
});

test('winning plays the victory sound and allows a new game', async ({ page }) => {
  await page.evaluate(() => {
    window.victorySoundPlayed = false;
    HTMLMediaElement.prototype.play = function () {
      window.victorySoundPlayed = true;
      return Promise.resolve();
    };
  });
  await winGame(page);
  await expect(page.getByRole('heading', { name: 'You are the winner!' })).toBeVisible();
  await expect(page.getByText('Guess Count: 12')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.victorySoundPlayed)).toBe(true);
  await expect(page.locator('audio')).toHaveAttribute('src', /gameOver/);
  const audioUrl = await page.locator('audio').getAttribute('src');
  expect((await page.request.get(audioUrl)).ok()).toBe(true);
  await page.getByRole('button', { name: 'Restart?' }).click();
  await expect(page.locator('.card')).toHaveCount(24);
  await expect(page.getByText('Guess Count: 0')).toBeVisible();
});

test('reports when victory audio is blocked', async ({ page }) => {
  await page.evaluate(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new Error('Audio blocked'));
  });
  await winGame(page);
  await expect(page.getByText('Victory sound could not be played by your browser.')).toBeVisible();
  await page.getByRole('button', { name: 'Restart?' }).click();
  await expect(page.getByText('Victory sound could not be played by your browser.')).toHaveCount(0);
});

test('board fits the viewport and cards are keyboard accessible', async ({ page }) => {
  await expect(page.locator('.card')).toHaveCount(24);
  const layout = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
    cards: [...document.querySelectorAll('.card')].map((card) => {
      const { left, right, width, height } = card.getBoundingClientRect();
      return { left, right, width, height };
    }),
  }));
  expect(layout.width).toBeLessThanOrEqual(layout.viewport);
  for (const card of layout.cards) {
    expect(card.left).toBeGreaterThanOrEqual(0);
    expect(card.right).toBeLessThanOrEqual(layout.viewport);
    expect(card.width).toBeCloseTo(card.height, 0);
  }
  const first = page.locator('.card').first();
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(first).not.toHaveAccessibleName(/hidden/);
});
