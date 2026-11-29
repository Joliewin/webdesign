import { expect, test } from '@playwright/test';
import { join } from 'node:path';

const screenshotDirectory = join(process.env.LOCALAPPDATA ?? process.cwd(), 'Temp', 'opencode');

test('keeps preview-aligned home actions usable at desktop and mobile sizes', async ({ page }) => {
  test.setTimeout(60000);

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /Come hungry/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Full Menu', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Your Favorites' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Find Our Location' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Order Now/ }).first()).toBeVisible();
    await expect(page.getByText(/Restaurant-confirmed favorites have not been listed yet/))
      .toBeVisible();
    await expect(page.getByRole('heading', { name: 'Visit Us' })).toBeAttached();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    await page.screenshot({
      path: join(screenshotDirectory, `story-6.3-home-${viewport.width}.png`),
      fullPage: true,
    });

    await page.getByRole('button', { name: 'Your Favorites' }).click();
    await expect(page.getByRole('region', { name: 'Your Favorites' })).toBeFocused();
    await expect(page.getByRole('heading', { name: 'Your Favorites' })).toBeInViewport();
    await page.getByRole('button', { name: 'Find Our Location' }).click();
    await expect(page.getByRole('heading', { name: 'Visit Us' })).toBeInViewport();
    await expect(page.getByRole('link', { name: /Get directions/ })).toHaveAttribute('target', '_blank');
    await expect(page.getByRole('banner')).toHaveClass(/is-solid/);

    if (viewport.width < 700) {
      const toggle = page.getByRole('button', { name: 'Open navigation' });
      await toggle.click();
      await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Visit Us', exact: true }).click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(page.getByRole('region', { name: 'Visit Us' })).toBeFocused();
      await expect(page.getByRole('heading', { name: 'Visit Us' })).toBeInViewport();
    }

    if (viewport.width < 700) {
      await page.getByRole('button', { name: 'Open navigation' }).click();
    }
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Our Story', exact: true }).click();
    await expect(page.getByRole('heading', { name: /One province/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Order Now/ }).first())
      .toBeVisible();
    await page.screenshot({
      path: join(screenshotDirectory, `story-6.3-story-${viewport.width}.png`),
      fullPage: true,
    });

    if (viewport.width < 700) {
      await page.getByRole('button', { name: 'Open navigation' }).click();
    }
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Visit Us', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Visit Us' })).toBeFocused();
    await expect(page.getByRole('heading', { name: 'Visit Us' })).toBeInViewport();

    if (viewport.width < 700) {
      await page.getByRole('button', { name: 'Open navigation' }).click();
    }
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'The menu' })).toBeVisible();
    await expect(page.getByRole('banner')).not.toHaveClass(/is-solid/);
    await expect.poll(() => page.getByRole('banner').evaluate(
      (header) => getComputedStyle(header).backgroundColor,
    )).toBe('rgba(0, 0, 0, 0)');
    const actions = page.getByRole('group', { name: 'Customer actions' });
    await expect(actions.getByRole('button', { name: /^Order Now/ })).toBeVisible();
    await expect(actions.getByRole('button', { name: 'AI Decide' })).toBeDisabled();
    await page.screenshot({
      path: join(screenshotDirectory, `story-6.3-menu-${viewport.width}.png`),
      fullPage: true,
    });
  }
});
