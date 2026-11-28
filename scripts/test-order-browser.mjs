import { execSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, expect } from '@playwright/test';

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
  await page.goto(`http://${host}:${port}`);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Add to order' }).first().waitFor();
  await page.getByRole('radio', { name: 'Synthetic mild option' }).check();
  await page.getByRole('checkbox', { name: /Synthetic test add-on/ }).check();
  await page.getByRole('button', { name: 'Add to order' }).first().click();
  await page.locator('input[autocomplete="name"]').fill(marker);
  await page.locator('input[autocomplete="tel"]').fill('5550100060');
  await page.screenshot({
    path: 'C:/Users/zchao/AppData/Local/Temp/opencode/yunnan-story5-checkout.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Submit pickup order' }).click();
  await expect(page.getByRole('heading', { name: 'Thank you.' })).toBeVisible();
  await expect(page.getByText(/^[A-F0-9]{12}$/)).toBeVisible();
  process.stdout.write('Browser cart, checkout, Edge submission, and confirmation passed.\n');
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
