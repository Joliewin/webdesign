import { execSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, expect } from '@playwright/test';
import { watchBrowserDiagnostics } from './browser-diagnostics.mjs';

const status = execSync('npx supabase status -o env', {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'ignore'],
});
const config = Object.fromEntries(status.split(/\r?\n/).flatMap((line) => {
  const match = /^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=/.exec(line);
  return match ? [[match[1], line.slice(match[0].length).replaceAll('"', '')]] : [];
}));
if (!config.API_URL || !config.ANON_KEY || !config.SERVICE_ROLE_KEY) {
  throw new Error('Start local Supabase before running the staff browser test.');
}

const api = config.API_URL.replace(/\/+$/, '');
const email = `synthetic-staff-${randomUUID()}@example.test`;
const password = `Synthetic-${randomUUID()}-P@ss`;
const customerName = `Staff Browser Order ${randomUUID()}`;
const screenshotDirectory = join(
  process.env.LOCALAPPDATA ?? process.cwd(),
  'Temp',
  'opencode',
);
const serviceHeaders = {
  apikey: config.SERVICE_ROLE_KEY,
  Authorization: `Bearer ${config.SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json',
};
const staffUserUrl = `${api}/auth/v1/admin/users`;
let staffUserId;
let browser;
const webServer = spawn(
  process.execPath,
  [
    'node_modules/vite/bin/vite.js',
    '--host',
    '127.0.0.1',
    '--port',
    '5178',
    '--strictPort',
    '--bypass-lock',
  ],
  {
    cwd: process.cwd(),
    env: {
      ...process.env,
      VITE_SUPABASE_URL: config.API_URL,
      VITE_SUPABASE_ANON_KEY: config.ANON_KEY,
    },
    stdio: 'ignore',
  },
);

async function waitForWebServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (webServer.exitCode !== null) throw new Error('The staff web server failed to start.');
    try {
      if ((await fetch('http://127.0.0.1:5178')).ok) return;
    } catch {
      // Keep waiting while Vite starts.
    }
    await delay(250);
  }
  throw new Error('The staff web server did not become available.');
}

async function main() {
  try {
    const userResponse = await fetch(staffUserUrl, {
      method: 'POST',
      headers: serviceHeaders,
      body: JSON.stringify({ email, password, email_confirm: true }),
    });
    const userBody = await userResponse.json();
    if (!userResponse.ok || !userBody.id) throw new Error('Could not provision synthetic local staff.');
    staffUserId = userBody.id;

    const allowlistResponse = await fetch(`${api}/rest/v1/staff_members`, {
      method: 'POST',
      headers: { ...serviceHeaders, Prefer: 'return=minimal' },
      body: JSON.stringify({ user_id: staffUserId }),
    });
    if (!allowlistResponse.ok) throw new Error('Could not allowlist synthetic local staff.');

    const orderResponse = await fetch(`${api}/functions/v1/submit-order`, {
      method: 'POST',
      headers: {
        apikey: config.ANON_KEY,
        Authorization: `Bearer ${config.ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        idempotencyKey: randomUUID(),
        customer: { name: customerName, phone: '5550100070', notes: '<script>synthetic()</script>' },
        pickup: { choice: 'asap' },
        items: [{
          menuItemId: 'a1000000-0000-4000-8000-000000000002',
          quantity: 1,
          optionIds: [],
        }],
      }),
    });
    const createdOrder = await orderResponse.json();
    if (!orderResponse.ok || !createdOrder.orderId) {
      throw new Error(`Could not create synthetic local order (HTTP ${orderResponse.status}).`);
    }

    await waitForWebServer();
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const checkDiagnostics = watchBrowserDiagnostics(page, [email, password, customerName, config.SERVICE_ROLE_KEY]);
    await page.goto('http://127.0.0.1:5178', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Staff' }).click();
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: `Order ${createdOrder.confirmationNumber}` }))
      .toBeVisible();
    await expect(page.getByText(customerName)).toBeVisible();
    await page.screenshot({
      path: join(screenshotDirectory, 'yunnan-story6-staff-desktop.png'),
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: join(screenshotDirectory, 'yunnan-story6-staff-mobile.png'),
      fullPage: true,
    });
    const testOrder = page.locator('.staff-order').filter({
      has: page.getByRole('heading', { name: `Order ${createdOrder.confirmationNumber}` }),
    });
    await testOrder.getByRole('combobox', {
      name: `Status for order ${createdOrder.confirmationNumber}`,
    }).selectOption('preparing');
    await testOrder.getByRole('button', { name: 'Save status' }).click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Staff' }).click();
    await expect(page.getByRole('combobox', {
      name: `Status for order ${createdOrder.confirmationNumber}`,
    })).toHaveValue('preparing');
    await checkDiagnostics();
    process.stdout.write('Staff sign-in, authorized order read, status update, and persisted revisit passed.\n');
  } finally {
    await browser?.close();
    webServer.kill();
    await fetch(`${api}/rest/v1/orders?customer_name=eq.${encodeURIComponent(customerName)}`, {
      method: 'DELETE',
      headers: serviceHeaders,
    }).catch(() => undefined);
    if (staffUserId) {
      await fetch(`${api}/rest/v1/staff_members?user_id=eq.${staffUserId}`, {
        method: 'DELETE',
        headers: serviceHeaders,
      }).catch(() => undefined);
      await fetch(`${staffUserUrl}/${staffUserId}`, {
        method: 'DELETE',
        headers: serviceHeaders,
      }).catch(() => undefined);
    }
  }
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'Staff browser test failed.'}\n`);
  process.exitCode = 1;
});
