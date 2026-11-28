import { expect, test } from '@playwright/test';

test('renders and navigates the shell without horizontal overflow on mobile', async ({
  page,
}) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', { name: 'A place at our table, coming soon.' }),
  ).toBeVisible();

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  }

  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'The menu' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText(
    'The menu is temporarily unavailable',
  );
});

test('provides keyboard focus and honors reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.keyboard.press('Tab');

  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await expect
    .poll(() =>
      page.locator('.primary-action').evaluate((button) => {
        const duration = getComputedStyle(button).transitionDuration;
        return duration.includes('0.00001s') || duration.includes('1e-05s');
      }),
    )
    .toBe(true);
});
