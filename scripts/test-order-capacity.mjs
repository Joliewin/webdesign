import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

function readLocalCredentials() {
  const status = execSync('npx supabase status -o env', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const values = Object.fromEntries(
    status.split(/\r?\n/).flatMap((line) => {
      const match = /^(API_URL|SERVICE_ROLE_KEY)="(.*)"$/.exec(line);
      return match ? [[match[1], match[2]]] : [];
    }),
  );
  if (!values.API_URL || !values.SERVICE_ROLE_KEY) {
    throw new Error('Local Supabase must be running to test scheduled order capacity.');
  }
  return values;
}

function localTimeToUtc(localTime, timeZone) {
  const [date, time] = localTime.split('T');
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const target = Date.UTC(year, month - 1, day, hour, minute);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  let candidate = target;
  for (let i = 0; i < 4; i += 1) {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(candidate)).map(({ type, value }) => [type, value]),
    );
    const represented = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    candidate += target - represented;
  }
  return new Date(candidate).toISOString();
}

async function main() {
  const { API_URL, SERVICE_ROLE_KEY } = readLocalCredentials();
  const api = API_URL.replace(/\/+$/, '');
  const headers = {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
  };
  const marker = `Capacity Test ${randomUUID()}`;
  const tz = 'America/Los_Angeles';
  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const today = Object.fromEntries(
    dateFormatter.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  const dayOffset = 2 + Math.floor(Math.random() * 300);
  const targetDate = new Date(Date.UTC(
    Number(today.year),
    Number(today.month) - 1,
    Number(today.day) + dayOffset,
    12,
  ));
  const dateParts = dateFormatter.formatToParts(targetDate);
  const date = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  const scheduledAt = localTimeToUtc(
    `${date.year}-${date.month}-${date.day}T19:00`,
    tz,
  );
  const endpoint = `${api}/rest/v1/rpc/submit_pickup_order`;
  const request = (index) => ({
    p_request: {
      idempotencyKey: randomUUID(),
      customer: { name: marker, phone: `555010${String(index).padStart(4, '0')}` },
      pickup: { choice: 'scheduled', scheduledAt },
      items: [{
        menuItemId: 'a1000000-0000-4000-8000-000000000002',
        quantity: 1,
        optionIds: [],
      }],
      clientSequence: index,
    },
  });

  try {
    const responses = await Promise.all(
      Array.from({ length: 12 }, (_, index) =>
        fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify(request(index)),
          signal: AbortSignal.timeout(15_000),
        }).then(async (response) => ({
          status: response.status,
          body: await response.json().catch(() => null),
        })),
      ),
    );
    const accepted = responses.filter(({ status }) => status === 200);
    const rejected = responses.filter(({ body }) => body?.message === 'ORDER_SLOT_FULL');
    if (accepted.length !== 8 || rejected.length !== 4) {
      throw new Error(
        `Expected 8 accepted and 4 capacity rejections; received ${accepted.length} and ${rejected.length}.`,
      );
    }
    process.stdout.write('Concurrent scheduled submissions: 8 accepted, 4 capacity rejections.\n');
  } finally {
    await fetch(
      `${api}/rest/v1/orders?customer_name=eq.${encodeURIComponent(marker)}`,
      { method: 'DELETE', headers },
    );
  }
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'Capacity test failed.'}\n`);
  process.exitCode = 1;
});
