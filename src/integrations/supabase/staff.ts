import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from './database.types';

export type OrderStatus = 'new' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export interface StaffOrderLine {
  id: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  selectedOptions: Json;
}

export interface StaffOrder {
  id: string;
  confirmationNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  notes: string | null;
  pickupChoice: 'asap' | 'scheduled';
  scheduledAt: string | null;
  submittedAt: string;
  status: OrderStatus;
  items: StaffOrderLine[];
}

const staffServiceError = 'The staff service is temporarily unavailable. Please try again.';

export async function readStaffOrders(
  client: SupabaseClient<Database>,
): Promise<StaffOrder[]> {
  const { data: orders, error: orderError } = await client
    .from('orders')
    .select(
      'id, confirmation_number, customer_name, customer_phone, customer_email, order_notes, pickup_choice, scheduled_pickup_at, submitted_at, status',
    )
    .order('submitted_at', { ascending: false });
  if (orderError) throw new Error(staffServiceError);

  if (!orders?.length) return [];
  const orderIds = orders.map(({ id }) => id);
  const { data: lines, error: lineError } = await client
    .from('order_items')
    .select('id, order_id, item_name_snapshot, unit_price_cents_snapshot, quantity, selected_options_snapshot')
    .in('order_id', orderIds);
  if (lineError) throw new Error(staffServiceError);

  const linesByOrder = new Map<string, StaffOrderLine[]>();
  for (const line of lines ?? []) {
    const orderLines = linesByOrder.get(line.order_id) ?? [];
    orderLines.push({
      id: line.id,
      name: line.item_name_snapshot,
      unitPriceCents: line.unit_price_cents_snapshot,
      quantity: line.quantity,
      selectedOptions: line.selected_options_snapshot,
    });
    linesByOrder.set(line.order_id, orderLines);
  }

  return orders.map((order) => ({
    id: order.id,
    confirmationNumber: order.confirmation_number,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    customerEmail: order.customer_email,
    notes: order.order_notes,
    pickupChoice: order.pickup_choice as 'asap' | 'scheduled',
    scheduledAt: order.scheduled_pickup_at,
    submittedAt: order.submitted_at,
    status: order.status as OrderStatus,
    items: linesByOrder.get(order.id) ?? [],
  }));
}

export async function updateStaffOrderStatus(
  client: SupabaseClient<Database>,
  orderId: string,
  status: OrderStatus,
) {
  const { data, error } = await client
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select('id')
    .maybeSingle();
  if (error || !data) throw new Error(staffServiceError);
}
