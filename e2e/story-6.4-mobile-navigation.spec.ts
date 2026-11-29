import { expect, test, type Locator } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://images.unsplash.com/**', (route) => route.abort());
});

async function expectInsideViewport(locator: Locator) {
  await expect(locator).toBeInViewport({ ratio: 1 });
  expect(await locator.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return bounds.left >= 0 && bounds.right <= innerWidth;
  })).toBe(true);
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
  test(`keeps the hamburger overlay and paired actions usable at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const hero = page.getByRole('heading', { name: /Come hungry/ });
    const initialHeroBounds = await hero.boundingBox();
    const toggle = page.getByRole('button', { name: /navigation/ });
    const navigation = page.getByRole('navigation', { name: 'Main navigation' });

    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expectInsideViewport(navigation);
    expect(await hero.boundingBox()).toEqual(initialHeroBounds);
    for (const name of ['Home', 'Menu', 'Our Story']) {
      await expect(navigation.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await page.keyboard.press('Tab');
    await expect(navigation.getByRole('button', { name: 'Home', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(navigation).toBeHidden();
    await expect(toggle).toBeFocused();

    const favorites = page.getByRole('region', { name: 'Your Favorites' });
    await page.getByRole('button', { name: 'Your Favorites', exact: true }).click();
    const ai = favorites.getByRole('button', { name: 'AI Decides' });
    const menu = favorites.getByRole('button', { name: 'View Full Menu' });
    await expectInsideViewport(ai);
    await expectInsideViewport(menu);
    const [aiBounds, menuBounds] = await favorites.locator('.favorites-heading__actions button')
      .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().toJSON()));
    expect(aiBounds.width).toBeCloseTo(menuBounds.width);
    expect(aiBounds.y).toBeCloseTo(menuBounds.y);
    expect(aiBounds.right).toBeLessThan(menuBounds.left);
    await expect(menu.locator('.favorites-menu-action__arrow')).toBeHidden();
    await expect(ai).toBeDisabled();
    await menu.click();
    await expect(page.getByRole('heading', { name: 'The menu' })).toBeVisible();
    await expect(navigation).toBeHidden();
  });

  test(`keeps the live category dropdown bounded and keyboard usable at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.getByRole('button', { name: 'Full Menu', exact: true }).click();
    const toggle = page.getByRole('button', { name: /^Browse a category/ });
    const navigation = page.getByRole('navigation', { name: 'Menu categories' });
    await expect(navigation).toBeHidden();
    await toggle.focus();
    await page.keyboard.press('Space');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expectInsideViewport(navigation);
    expect(await navigation.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
    await page.keyboard.press('Tab');
    await expect(navigation.getByRole('link').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(navigation).toBeHidden();
    await expect(toggle).toBeFocused();

    await toggle.click();
    const category = navigation.getByRole('link').nth(2);
    const name = (await category.innerText()).trim();
    await category.focus();
    await page.keyboard.press('Enter');
    await expect(navigation).toBeHidden();
    await expect(toggle).toContainText(name);
    await expect(page.getByRole('region', { name, exact: true })).toBeFocused();
    await expect(page.getByRole('heading', { name, exact: true })).toBeInViewport();

    const search = page.getByRole('searchbox', { name: 'Search the menu' });
    await toggle.click();
    await search.fill('Rice / 米饭');
    await expect(navigation).toBeHidden();
    await expect(page.getByRole('region', { name: 'Rice / 米饭', exact: true })).toBeVisible();
  });
}
