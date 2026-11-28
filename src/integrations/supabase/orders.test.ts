import { afterEach, describe, expect, it, vi } from 'vitest';
import { lineUnitPrice, submitPickupOrder, type CartLine } from './orders';

afterEach(() => vi.unstubAllGlobals());

describe('pickup order data boundary', () => {
  it('calculates a display subtotal from active add-on choices', () => {
    const line = {
      item: {
        id: 'item-1',
        price_cents: 1200,
        options: [
          { id: 'spice', option_kind: 'spice', price_delta_cents: 0 },
          { id: 'add-on', option_kind: 'add_on', price_delta_cents: 250 },
        ],
      },
      optionIds: ['spice', 'add-on'],
      quantity: 2,
    } as CartLine;

    expect(lineUnitPrice(line)).toBe(1450);
  });

  it('returns a stored confirmation only after successful submission', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        orderId: 'order-id',
        confirmationNumber: 'A1B2C3D4E5F6',
        duplicate: false,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(submitPickupOrder(
      {
        idempotencyKey: 'test-key',
        customer: { name: 'Test', phone: '5550100000' },
        pickup: { choice: 'asap' },
        items: [{ menuItemId: 'item-1', quantity: 1, optionIds: [] }],
      },
      { url: 'https://example.supabase.co', anonKey: 'public-test-key' },
    )).resolves.toMatchObject({ confirmationNumber: 'A1B2C3D4E5F6' });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://example.supabase.co/functions/v1/submit-order',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('sanitizes failed service responses and rejects insecure remote URLs', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Safe rejection.' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const request = {
      idempotencyKey: 'test-key',
      customer: { name: 'Test', phone: '5550100000' },
      pickup: { choice: 'asap' as const },
      items: [{ menuItemId: 'item-1', quantity: 1, optionIds: [] }],
    };

    await expect(
      submitPickupOrder(request, {
        url: 'https://example.supabase.co',
        anonKey: 'public-test-key',
      }),
    ).rejects.toThrow('Safe rejection.');
    await expect(
      submitPickupOrder(request, {
        url: 'http://public.example.test',
        anonKey: 'public-test-key',
      }),
    ).rejects.toThrow('We could not submit your order. Please try again.');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
