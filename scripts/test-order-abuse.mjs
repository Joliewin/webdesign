import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const status = execSync('npx supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const config = Object.fromEntries(status.split(/\r?\n/).flatMap((line) => {
  const match = /^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)="(.*)"$/.exec(line);
  return match ? [[match[1], match[2]]] : [];
}));
if (!config.API_URL || !config.ANON_KEY || !config.SERVICE_ROLE_KEY) throw new Error('Local Supabase is required.');

const api = config.API_URL.replace(/\/+$/, '');
const marker = `Abuse Test ${randomUUID()}`;
const phone = `555${String(Math.floor(Math.random() * 10000000)).padStart(7, '0')}`;
const otherPhone = `556${phone.slice(3)}`;
const headers = { apikey: config.ANON_KEY, Authorization: `Bearer ${config.ANON_KEY}`, 'Content-Type': 'application/json' };
const request = (key, number) => ({
  idempotencyKey: key,
  customer: { name: marker, phone: number },
  pickup: { choice: 'asap' },
  items: [{ menuItemId: 'a1000000-0000-4000-8000-000000000002', quantity: 1, optionIds: [] }],
});
const send = async (body) => {
  const response = await fetch(`${api}/functions/v1/submit-order`, {
    method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(30000),
  });
  return { status: response.status, body: await response.json() };
};

try {
  const inputs = Array.from({ length: 8 }, (_, i) => request(randomUUID(), i % 2 ? `+1 (${phone.slice(0, 3)}) ${phone.slice(3, 6)}-${phone.slice(6)}` : phone));
  const results = await Promise.all(inputs.map(send));
  const accepted = results.filter(({ status: code }) => code === 200);
  const rejected = results.filter(({ status: code, body }) => code === 429 && /try again later/i.test(body.error));
  if (accepted.length !== 3 || rejected.length !== 5) throw new Error(`Expected 3 accepted and 5 throttled; got ${accepted.length} and ${rejected.length}.`);
  const retry = await send(inputs[results.findIndex(({ status: code }) => code === 200)]);
  if (retry.status !== 200 || retry.body.duplicate !== true) throw new Error('A retry at the limit must return its original confirmation.');
  const other = await send(request(randomUUID(), otherPhone));
  if (other.status !== 200) throw new Error('A different phone number on the same local IP must be accepted.');
  process.stdout.write('Concurrent phone limit, formatted-number normalization, retry, and shared-IP customer passed.\n');
} finally {
  await fetch(`${api}/rest/v1/orders?customer_name=eq.${encodeURIComponent(marker)}`, {
    method: 'DELETE',
    headers: { apikey: config.SERVICE_ROLE_KEY, Authorization: `Bearer ${config.SERVICE_ROLE_KEY}` },
  });
}
