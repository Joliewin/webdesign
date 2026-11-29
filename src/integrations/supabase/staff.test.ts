import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import type { Database } from './database.types';
import { readStaffOrders, updateStaffOrderStatus } from './staff';

const order = {
  id: 'one', confirmation_number: 'ABC123', customer_name: 'Customer',
  customer_phone: '5550100000', customer_email: null, order_notes: null,
  pickup_choice: 'asap', scheduled_pickup_at: null, submitted_at: '2026-01-01',
  status: 'new',
};
const line = {
  id: 'line', order_id: 'one', item_name_snapshot: 'Noodles',
  unit_price_cents_snapshot: 1200, quantity: 2, selected_options_snapshot: [],
};

function makeClient(
  orderResult: unknown,
  lineResult: unknown = { data: [], error: null },
  updateResult: unknown = { data: { id: 'one' }, error: null },
) {
  const orderQuery = vi.fn().mockResolvedValue(orderResult);
  const lineQuery = vi.fn().mockResolvedValue(lineResult);
  const maybeSingle = vi.fn().mockResolvedValue(updateResult);
  const update = vi.fn(() => ({ eq: () => ({ select: () => ({ maybeSingle }) }) }));
  const from = vi.fn((table: string) => table === 'orders'
    ? { select: () => ({ order: orderQuery }), update }
    : { select: () => ({ in: lineQuery }) });
  return { client: { from } as unknown as SupabaseClient<Database>, from, update, lineQuery };
}

describe('staff order data boundary', () => {
  it('maps orders and groups their stored item snapshots', async () => {
    const { client, lineQuery } = makeClient(
      { data: [order, { ...order, id: 'two' }], error: null },
      { data: [line, { ...line, id: 'line-2' }], error: null },
    );
    const result = await readStaffOrders(client);
    expect(lineQuery).toHaveBeenCalledWith('order_id', ['one', 'two']);
    expect(result[0]).toMatchObject({
      id: 'one', confirmationNumber: 'ABC123', customerPhone: '5550100000',
      items: [{ id: 'line', name: 'Noodles', unitPriceCents: 1200 }, { id: 'line-2' }],
    });
    expect(result[1].items).toEqual([]);
  });

  it('returns an empty list without reading lines when no orders exist', async () => {
    const { client, from } = makeClient({ data: null, error: null });
    await expect(readStaffOrders(client)).resolves.toEqual([]);
    expect(from).toHaveBeenCalledTimes(1);
  });

  it('treats missing item rows as an empty list', async () => {
    const { client } = makeClient({ data: [order], error: null }, { data: null, error: null });
    expect((await readStaffOrders(client))[0].items).toEqual([]);
  });

  it.each([
    [{ data: null, error: new Error('secret order details') }, { data: [], error: null }],
    [{ data: [order], error: null }, { data: null, error: new Error('secret item details') }],
  ])('sanitizes failures while loading orders or lines', async (orders, lines) => {
    const { client } = makeClient(orders, lines);
    await expect(readStaffOrders(client)).rejects.toThrow('The staff service is temporarily unavailable. Please try again.');
  });

  it('updates only the requested status', async () => {
    const { client, update } = makeClient(null);
    await expect(updateStaffOrderStatus(client, 'one', 'ready')).resolves.toBeUndefined();
    expect(update).toHaveBeenCalledWith({ status: 'ready' });
  });

  it.each([
    { data: null, error: null },
    { data: null, error: new Error('sensitive diagnostic') },
  ])('rejects missing or failed status updates without leaking diagnostics', async (result) => {
    const { client } = makeClient(null, null, result);
    await expect(updateStaffOrderStatus(client, 'one', 'ready')).rejects.toThrow(
      'The staff service is temporarily unavailable. Please try again.',
    );
  });
});
