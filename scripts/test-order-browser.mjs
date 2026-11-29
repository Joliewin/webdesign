import { execSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, expect } from '@playwright/test';
import { watchBrowserDiagnostics } from './browser-diagnostics.mjs';

const status = execSync('npx supabase status -o env', {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'ignore'],
});
const credentials = Object.fromEntries(
  status.split(/\r?\n/).flatMap((line) => {
    const match = /^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=/.exec(line);
    return match
      ? [[match[1], line.slice(match[0].length).replaceAll('"', '')]]
      : [];
  }),
);
if (!credentials.API_URL || !credentials.ANON_KEY || !credentials.SERVICE_ROLE_KEY) {
  throw new Error('Start local Supabase before running the browser order test.');
}

const host = '127.0.0.1';
const port = 5177;
const marker = `Browser Order Test ${randomUUID()}`;
const server = spawn(
  process.execPath,
  [
    'node_modules/vite/bin/vite.js',
    '--host',
    host,
    '--port',
    String(port),
    '--strictPort',
    '--bypass-lock',
  ],
  {
    cwd: process.cwd(),
    env: {
      ...process.env,
      VITE_SUPABASE_URL: credentials.API_URL,
      VITE_SUPABASE_ANON_KEY: credentials.ANON_KEY,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  },
);
let serverError = '';
server.stderr.setEncoding('utf8');
server.stderr.on('data', (chunk) => { serverError += chunk; });
let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (server.exitCode !== null) {
      throw new Error(`The local application did not start. ${serverError.trim()}`);
    }
    try {
      const response = await fetch(`http://${host}:${port}`);
      if (response.ok) return;
    } catch {
      // The Vite server is still starting.
    }
    await delay(250);
  }
  throw new Error('The local application did not become available.');
}

try {
  await waitForServer();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  const checkDiagnostics = watchBrowserDiagnostics(page, [marker, credentials.SERVICE_ROLE_KEY]);
  await page.goto(`http://${host}:${port}`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: /^Add \+/ }).first().waitFor();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect(page.getByRole('searchbox', { name: 'Search the menu' })).toBeVisible();
    await page.getByRole('searchbox').fill('no-such-synthetic-dish');
    await expect(page.getByText('No dishes or categories found. Try another search.')).toBeVisible();
    await page.getByRole('searchbox').fill('Rice / 米饭');
    const workbookRice = page.getByRole('region', { name: 'Rice / 米饭', exact: true });
    await expect(workbookRice).toContainText('$1.50');
    const [name, addButton, price] = await Promise.all([
      workbookRice.getByRole('heading').boundingBox(),
      workbookRice.getByRole('button', { name: /^Add \+/ }).boundingBox(),
      workbookRice.getByText('$1.50', { exact: true }).boundingBox(),
    ]);
    expect(name.x + name.width).toBeLessThanOrEqual(addButton.x);
    expect(addButton.x + addButton.width).toBeLessThanOrEqual(price.x);
    await page.getByRole('searchbox').fill('');
    if (width === 390) {
      const toggle = page.getByRole('button', { name: /^Browse a category/ });
      const categories = page.getByRole('navigation', { name: 'Menu categories' });
      await expect(categories).toBeHidden();
      await toggle.click();
      const category = categories.getByRole('link').nth(1);
      const categoryName = (await category.innerText()).trim();
      await category.click();
      await expect(categories).toBeHidden();
      await expect(page.getByRole('region', { name: categoryName, exact: true })).toBeInViewport();
      await page.getByRole('searchbox').focus();
    }
    await expect.poll(() => page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    )).toBe(true);
    await page.screenshot({
      path: `C:/Users/zchao/AppData/Local/Temp/opencode/story-6.1-menu-${width}.png`,
      fullPage: true,
    });
  }
  await page.getByRole('radio', { name: 'Synthetic mild option' }).check();
  await page.getByRole('checkbox', { name: /Synthetic test add-on/ }).check();
  await page.getByRole('button', { name: /^Add \+/ }).first().click();
  await page.locator('#floating-order-action').click();
  await page.locator('input[autocomplete="name"]').fill(marker);
  await page.locator('input[autocomplete="tel"]').fill('5550100060');
  await page.getByRole('button', { name: 'Close your order' }).click();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Our Story', exact: true }).click();
  await page.locator('#floating-order-action').click();
  await expect(page.locator('input[autocomplete="name"]')).toHaveValue(marker);
  await expect(page.getByRole('spinbutton').first()).toHaveValue('1');
  const submitUrl = '**/functions/v1/submit-order';
  await page.route(submitUrl, (route) => route.request().method() === 'POST'
    ? route.fulfill({
      status: 503,
      contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'Order submission is temporarily unavailable.' }),
    })
    : route.continue());
  await page.getByRole('button', { name: 'Submit pickup order' }).click();
  await expect(page.getByRole('alert')).toContainText('Order submission is temporarily unavailable.');
  await expect(page.getByRole('heading', { name: 'Thank you.' })).toHaveCount(0);
  await page.unroute(submitUrl);
  await page.screenshot({
    path: 'C:/Users/zchao/AppData/Local/Temp/opencode/yunnan-story5-checkout.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Submit pickup order' }).click();
  await expect(page.getByRole('heading', { name: 'Thank you.' })).toBeVisible();
  await expect(page.getByText(/^[A-F0-9]{12}$/)).toBeVisible();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const confirmation = await page.getByRole('status', { name: 'Thank you.' }).boundingBox();
    expect(confirmation.x).toBeGreaterThan(0);
    expect(Math.abs(confirmation.x + confirmation.width / 2 - width / 2)).toBeLessThan(10);
  }
  await checkDiagnostics();
  process.stdout.write('Browser simulated submission failure, retry, checkout, and confirmation passed.\n');
} finally {
  await browser?.close();
  server.kill();
  await fetch(
    `${credentials.API_URL}/rest/v1/orders?customer_name=eq.${encodeURIComponent(marker)}`,
    {
      method: 'DELETE',
      headers: {
        apikey: credentials.SERVICE_ROLE_KEY,
        Authorization: `Bearer ${credentials.SERVICE_ROLE_KEY}`,
      },
    },
  ).catch(() => undefined);
}
