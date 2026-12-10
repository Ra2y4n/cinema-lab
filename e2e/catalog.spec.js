import { expect, test } from '@playwright/test';

test('homepage retains its approved grid and connects the catalog pages', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'The programme' })).toBeVisible();
  await expect(page.locator('.poster-grid > .poster')).toHaveCount(32);
  await expect(page.locator('.poster-grid img').nth(1)).toHaveAttribute('src', /fleabag/);
  await expect(page.locator('.poster-grid')).toHaveCSS('display', 'grid');
  await page.getByRole('link', { name: 'Discover', exact: true }).click();
  await expect(page).toHaveURL(/\/discover\/$/);
  await expect(page.locator('#results .item-card').first()).toBeVisible();
});

test('linked programme artwork opens its film or filmmaker page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Past Lives', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Past Lives' })).toBeVisible();
  await page.goto('/');
  await page.getByRole('link', { name: 'David Fincher', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'David Fincher' })).toBeVisible();
});

test('search, filters, sorting, discover modes and pagination work', async ({ page }) => {
  await page.goto('/discover/');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.locator('#page-number')).toContainText('Page 2');
  await page.getByRole('link', { name: 'Clear filters' }).click();
  await page.getByRole('combobox', { name: 'Browse', exact: true }).selectOption('upcoming');
  await page.getByRole('button', { name: 'Show films' }).click();
  await expect(page.getByRole('link', { name: /The Sunday Screening/ })).toBeVisible();
  await page.getByLabel('Movie title').fill('Past Lives');
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ko');
  await page.getByRole('combobox', { name: 'Sort by', exact: true }).selectOption('rating');
  await page.getByRole('button', { name: 'Show films' }).click();
  await expect(page.locator('#results .item-card')).toHaveCount(1);
  await expect(page).toHaveURL(/q=Past\+Lives/);
  await page.getByRole('link', { name: /Past Lives/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Past Lives' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Celine Song/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Greta Lee/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Related films' })).toBeVisible();
});

test('filmmaker profiles and collection details connect back to films', async ({ page }) => {
  await page.goto('/filmmakers/');
  await page.getByRole('link', { name: /David Fincher/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'David Fincher' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Filmography' })).toBeVisible();
  await page.getByRole('link', { name: /Se7en/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Se7en' })).toBeVisible();
  await page.getByRole('link', { name: 'Collections', exact: true }).click();
  await page.getByRole('link', { name: /India on film/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'India on film' })).toBeVisible();
  await expect(page.getByRole('link', { name: /The Lunchbox/ })).toBeVisible();
});

test('trailers load on demand and the mobile layout fits the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ body: 'Trailer embed' }));
  await page.goto('/movies/?id=414906');
  await expect(page.getByRole('heading', { level: 1, name: 'The Batman' })).toBeVisible();
  await expect(page.locator('iframe.trailer')).toHaveCount(0);
  await page.getByRole('button', { name: 'Official trailer' }).click();
  await expect(page.locator('iframe.trailer')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\//);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => document.documentElement.clientWidth));
  await page.goto('/');
  expect(await page.locator('.poster-grid').evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length)).toBe(2);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to the programme' })).toBeFocused();
});
