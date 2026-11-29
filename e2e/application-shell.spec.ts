import { expect, test } from '@playwright/test';
import { join } from 'node:path';

const screenshotDirectory = join(process.env.LOCALAPPDATA ?? process.cwd(), 'Temp', 'opencode');

test('renders and navigates the shell without horizontal overflow on mobile', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto('/');

  await expect(
    page.getByRole('heading', { name: /Come hungry.*Leave enchanted/ }),
  ).toBeVisible();

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: join(screenshotDirectory, `story-6.1-home-${viewport.width}.png`), fullPage: true });
    if (viewport.width < 700) await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Our Story', exact: true }).click();
    await expect(page.getByRole('heading', { name: /One province/ })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: join(screenshotDirectory, `story-6.1-story-${viewport.width}.png`), fullPage: true });
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
    if (viewport.width < 700) await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('button', { name: 'Home', exact: true }).click();
  }

  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'The menu' })).toBeVisible();
});

test('provides keyboard focus and honors reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.keyboard.press('Tab');

  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await expect
    .poll(() =>
      page.locator('.primary-action').first().evaluate((button) => {
        const duration = getComputedStyle(button).transitionDuration;
        return duration.includes('0.00001s') || duration.includes('1e-05s');
      }),
    )
    .toBe(true);
});

test('mobile navigation hides collapsed controls and returns focus with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeHidden();
  const toggle = page.getByRole('button', { name: 'Open navigation' });
  await toggle.click();
  await page.getByRole('button', { name: 'Menu', exact: true }).focus();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#main-navigation')).not.toContainText('Staff');
});

test('captures the approved composition reference for desktop and mobile review', async ({ page }) => {
  test.setTimeout(60000);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/design/preview/preview-yunnan.html');
    await page.screenshot({ path: join(screenshotDirectory, `story-6.1-reference-home-${width}.png`), fullPage: true });
    await page.evaluate(() => { location.hash = 'our-story'; });
    await page.locator('#story-page:not([hidden])').waitFor();
    await page.screenshot({ path: join(screenshotDirectory, `story-6.1-reference-story-${width}.png`), fullPage: true });
    await page.evaluate(() => { location.hash = 'menu'; });
    await page.locator('#menu-page:not([hidden])').waitFor();
    await page.screenshot({ path: join(screenshotDirectory, `story-6.1-reference-menu-${width}.png`), fullPage: true });
  }
});

test('remains usable when illustrative photography is unavailable', async ({ page }) => {
  await page.route('https://images.unsplash.com/**', (route) => route.abort());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: /Come hungry/ })).toBeVisible();
  await page.getByRole('button', { name: 'Full Menu', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'The menu' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Our Story', exact: true }).click();
  await expect(page.getByRole('heading', { name: /One province/ })).toBeVisible();
});
