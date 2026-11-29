import { expect, test } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`current cart merges additions and supports its dialog at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Full Menu', exact: true }).click();
    const search = page.getByRole('searchbox', { name: 'Search the menu' });
    await expect(search).toBeVisible();
    await search.fill('Rice / 米饭');
    const rice = page.getByRole('region', { name: 'Rice / 米饭', exact: true });
    await expect(rice).toContainText('$1.50');
    const add = rice.getByRole('button', { name: /^Add \+/ });
    await add.click();
    await add.click();
    const order = page.locator('#floating-order-action');
    await expect(order).toHaveAccessibleName('Order Now, 2 items in your order');
    await order.click();
    const dialog = page.getByRole('dialog', { name: 'Your order' });
    await expect(dialog).toBeVisible();
    await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Tab');
    await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
    await expect(dialog.getByRole('spinbutton', { name: /Quantity for Rice/ })).toHaveValue('2');
    await expect(dialog.getByText('$3.00')).toHaveCount(2);
    await dialog.getByRole('button', { name: /Increase quantity/ }).click();
    await expect(dialog.getByRole('spinbutton')).toHaveValue('3');
    await dialog.getByRole('button', { name: /Decrease quantity/ }).click();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(order).toBeFocused();
    await order.click();
    await dialog.getByRole('button', { name: 'Remove' }).click();
    await expect(dialog.getByText('Your order is empty. Add a dish to get started.')).toBeVisible();
    await expect(order).toHaveAccessibleName('Order Now, 0 items in your order');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('announces additions and skips the flying animation with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Full Menu', exact: true }).click();
  await page.getByRole('searchbox').fill('Rice / 米饭');
  await page.getByRole('region', { name: 'Rice / 米饭', exact: true })
    .getByRole('button', { name: /^Add \+/ }).click();
  await expect(page.getByRole('status').filter({ hasText: /added to Your Order/ })).toHaveCount(1);
  await expect(page.locator('.order-flying-item')).toHaveCount(0);
});
