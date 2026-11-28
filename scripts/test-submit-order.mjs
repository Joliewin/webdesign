import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const status = execSync('npx supabase status -o env', {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'ignore'],
});
const values = Object.fromEntries(
  status.split(/\r?\n/).flatMap((line) => {
    const match = /^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=/.exec(line);
    if (!match) return [];
    return [[match[1], line.slice(match[0].length).replaceAll('"', '')]];
  }),
);
if (!values.API_URL || !values.ANON_KEY || !values.SERVICE_ROLE_KEY) {
  throw new Error('Start local Supabase before running this integration test.');
}

const marker = `Edge Function Test ${randomUUID()}`;
const request = {
  idempotencyKey: randomUUID(),
  customer: { name: marker, phone: '5550100050' },
  pickup: { choice: 'asap' },
  items: [{
    menuItemId: 'a1000000-0000-4000-8000-000000000002',
    quantity: 1,
    optionIds: [],
  }],
};
const endpoint = `${values.API_URL}/functions/v1/submit-order`;
const headers = {
  apikey: values.ANON_KEY,
  Authorization: `Bearer ${values.ANON_KEY}`,
  'Content-Type': 'application/json',
};

async function main() {
  try {
    const first = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(request),
    });
    const firstBody = await first.json();
    if (!first.ok || !firstBody.confirmationNumber) {
      throw new Error(`Edge submission failed with HTTP ${first.status}.`);
    }

    const duplicate = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(request),
    });
    const duplicateBody = await duplicate.json();
    if (
      !duplicate.ok ||
      duplicateBody.duplicate !== true ||
      duplicateBody.confirmationNumber !== firstBody.confirmationNumber
    ) {
      throw new Error('Idempotent retry did not return the original confirmation.');
    }

    const conflict = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...request,
        customer: { ...request.customer, name: `${marker} changed` },
      }),
    });
    const conflictBody = await conflict.json();
    if (
      conflict.status !== 409 ||
      conflictBody.error !== 'This order could not be submitted. Please start again.' ||
      JSON.stringify(conflictBody).includes('ORDER_IDEMPOTENCY_CONFLICT')
    ) {
      throw new Error('Idempotency conflict was not safely mapped.');
    }

    const invalid = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...request,
        idempotencyKey: 'not-a-uuid',
        customer: { ...request.customer, name: `${marker} invalid` },
      }),
    });
    const invalidBody = await invalid.json();
    if (
      invalid.status !== 400 ||
      invalidBody.error !== 'Check your order details and try again.'
    ) {
      throw new Error('Invalid input was not safely mapped to a client error.');
    }

    process.stdout.write('Edge submission, idempotent retry, and error mapping passed.\n');
  } finally {
    await fetch(
      `${values.API_URL}/rest/v1/orders?customer_name=eq.${encodeURIComponent(marker)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: values.SERVICE_ROLE_KEY,
          Authorization: `Bearer ${values.SERVICE_ROLE_KEY}`,
        },
      },
    );
  }
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'Edge test failed.'}\n`);
  process.exitCode = 1;
});
