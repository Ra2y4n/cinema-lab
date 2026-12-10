import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('a browser account can save films and manage persistent custom lists', async ({ page }) => {
  const email = `viewer-${randomUUID()}@example.test`;
  const password = 'secure-password-for-a-browser-test';
  const review = 'A thoughtful film about the paths we take.';

  await page.goto('/movies/?id=666277');
  await page.getByRole('link', { name: 'Sign in to save this film' }).click();
  const register = page.locator('#register');
  await register.getByLabel('Name').fill('Cinema Viewer');
  await register.getByLabel('Email').fill(email);
  await register.getByLabel('Password').fill(password);
  await register.getByRole('button', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { name: 'Cinema Viewer' })).toBeVisible();
  await page.getByRole('link', { name: 'Return to film' }).click();

  for (const [key, name] of [['watchlist', 'Watchlist'], ['favourite', 'Favourite'], ['watched', 'Watched']]) {
    const button = page.getByRole('button', { name, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(`button[name="${key}"]`)).toBeEnabled();
  }
  await page.getByLabel('Personal rating out of 10').selectOption('9');
  await page.getByLabel('Review', { exact: true }).fill(review);
  await page.getByRole('button', { name: 'Save rating and review' }).click();
  await expect(page.getByText('Saved to My Cinema.')).toBeVisible();

  await page.getByRole('link', { name: 'My Cinema', exact: true }).click();
  await page.getByRole('button', { name: 'Viewing history' }).click();
  const entry = page.locator('#entries');
  await expect(entry.getByText(review)).toBeVisible();
  await expect(entry).toContainText('9/10');
  await expect(page.locator('#statistics')).toContainText('9.0/10');
  const create = page.locator('#create-list');
  await create.getByLabel('List name').fill('Weekend films');
  await create.getByRole('button', { name: 'Create list' }).click();
  const list = page.locator('#lists article');
  await expect(list.getByRole('heading', { name: 'Weekend films' })).toBeVisible();
  await list.getByLabel('List name').fill('Weekend favourites');
  await list.getByRole('checkbox', { name: 'Past Lives' }).check();
  await list.getByRole('button', { name: 'Save changes' }).click();
  await expect(list.getByRole('heading', { name: 'Weekend favourites' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  const login = page.locator('#login');
  await login.getByLabel('Email').fill(email);
  await login.getByLabel('Password').fill(password);
  await login.getByRole('button', { name: 'Sign in' }).click();
  await expect(list.getByRole('checkbox', { name: 'Past Lives' })).toBeChecked();
  await expect(entry.getByText(review)).toBeVisible();
  await list.getByRole('button', { name: 'Delete list' }).click();
  await list.getByRole('button', { name: 'Confirm deletion' }).click();
  await expect(page.getByText('You have no custom lists yet.')).toBeVisible();
});
