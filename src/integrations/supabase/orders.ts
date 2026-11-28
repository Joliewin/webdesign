import type { MenuEntry } from './menu';

export interface CartLine {
  lineId: string;
  item: MenuEntry;
  quantity: number;
  optionIds: string[];
}

export interface PickupOrderRequest {
  idempotencyKey: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    notes?: string;
  };
  pickup: {
    choice: 'asap' | 'scheduled';
    scheduledAt?: string;
  };
  items: Array<{
    menuItemId: string;
    quantity: number;
    optionIds: string[];
  }>;
}

export interface OrderConfirmation {
  orderId: string;
  confirmationNumber: string;
  duplicate: boolean;
}

const genericError = 'We could not submit your order. Please try again.';

export async function submitPickupOrder(
  request: PickupOrderRequest,
  config: { url: string; anonKey: string },
): Promise<OrderConfirmation> {
  if (!config.url || !config.anonKey) throw new Error(genericError);

  let apiUrl: URL;
  try {
    apiUrl = new URL(config.url);
  } catch {
    throw new Error(genericError);
  }
  const isLocalHttp =
    apiUrl.protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(apiUrl.hostname);
  if (apiUrl.protocol !== 'https:' && !isLocalHttp) throw new Error(genericError);

  let response: Response;
  try {
    response = await fetch(`${apiUrl.toString().replace(/\/+$/, '')}/functions/v1/submit-order`, {
      method: 'POST',
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });
  } catch {
    throw new Error(genericError);
  }

  const body = await response.json().catch(() => null) as
    | (OrderConfirmation & { error?: string })
    | null;
  if (!response.ok) throw new Error(body?.error || genericError);
  if (
    !body ||
    typeof body.orderId !== 'string' ||
    typeof body.confirmationNumber !== 'string'
  ) {
    throw new Error(genericError);
  }
  return body;
}

export function lineUnitPrice(line: CartLine) {
  return line.item.price_cents + line.item.options
    .filter((option) => line.optionIds.includes(option.id) && option.option_kind === 'add_on')
    .reduce((sum, option) => sum + option.price_delta_cents, 0);
}
