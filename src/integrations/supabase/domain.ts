import type { Database } from './database.types';

type Tables = Database['public']['Tables'];

export type MenuItem = Tables['menu_items']['Row'];
export type MenuItemOption = Tables['menu_item_options']['Row'];
export type PersistedOrder = Tables['orders']['Row'];
export type PersistedOrderItem = Tables['order_items']['Row'];

export type PickupChoice = PersistedOrder['pickup_choice'];
export type OrderStatus = PersistedOrder['status'];
export type MenuOptionKind = MenuItemOption['option_kind'];

export type OrderLineSnapshot = Pick<
  PersistedOrderItem,
  | 'item_name_snapshot'
  | 'unit_price_cents_snapshot'
  | 'quantity'
  | 'selected_options_snapshot'
>;
