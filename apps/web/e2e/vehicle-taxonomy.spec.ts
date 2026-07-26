import { expect, test } from '@playwright/test';

test('resolves the seeded Land Cruiser 100 canonical page', async ({ page }) => {
  await page.goto('/toyota/land-cruiser/100');

  await expect(page).toHaveURL('/toyota/land-cruiser/100');
  await expect(page.getByRole('heading', { name: 'Land Cruiser 100' })).toBeVisible();
  await expect(page.getByLabel('Хлебные крошки')).toContainText('Toyota');
  await expect(page.getByLabel('Хлебные крошки')).toContainText('Land Cruiser');
  await expect(page.getByLabel('Хлебные крошки')).toContainText('100');
});

test('returns a not-found response for an unknown canonical vehicle route', async ({ page }) => {
  const response = await page.goto('/toyota/land-cruiser/unknown');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Страница не найдена' })).toBeVisible();
});

test('does not create a nested URL for a fitment filter', async ({ page }) => {
  const response = await page.goto('/toyota/land-cruiser/100/facelift');

  expect(response?.status()).toBe(404);
});

test('permanently redirects the one retained prototype URL to its canonical vehicle page', async ({ page }) => {
  const redirect = await page.request.get('/toyota/land-cruiser-100', { maxRedirects: 0 });

  expect(redirect.status()).toBe(308);
  expect(redirect.headers().location).toBe('/toyota/land-cruiser/100');

  const response = await page.goto('/toyota/land-cruiser-100');

  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL('/toyota/land-cruiser/100');
});

test('keeps control protected while the development sign-in page remains reachable without a redirect loop', async ({ page }) => {
  const protectedResponse = await page.request.get('/control', { maxRedirects: 0 });

  expect(protectedResponse.status()).toBe(307);
  expect(protectedResponse.headers().location).toBe('/signin?callbackUrl=%2Fcontrol');

  const signInResponse = await page.goto('/signin?callbackUrl=%2Fcontrol');
  expect(signInResponse?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Вход для сотрудников' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Продолжить как development user' })).toBeVisible();
});

test('signs in the configured development user and returns to control', async ({ page }) => {
  await page.goto('/signin?callbackUrl=%2Fcontrol');
  await page.getByRole('button', { name: 'Продолжить как development user' }).click();

  await expect(page).toHaveURL('/control');
  await expect(page.getByRole('heading', { name: 'Сегодня' })).toBeVisible();
});

test('leaves public routes publicly reachable', async ({ page }) => {
  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
});
