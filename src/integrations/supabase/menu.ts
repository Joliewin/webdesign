import type { MenuItem, MenuItemOption } from './domain';

export interface MenuEntry extends MenuItem {
  options: MenuItemOption[];
}

interface MenuConfig {
  url: string;
  anonKey: string;
}

export async function readActiveMenu(
  config: MenuConfig,
  signal?: AbortSignal,
): Promise<MenuEntry[]> {
  if (!config.url || !config.anonKey) {
    throw new Error('Menu service is not configured.');
  }

  const configuredUrl = new URL(config.url);
  const isLocalHttp =
    configuredUrl.protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(configuredUrl.hostname);
  if (configuredUrl.protocol !== 'https:' && !isLocalHttp) {
    throw new Error('Menu service request failed.');
  }

  const baseUrl = configuredUrl.toString().replace(/\/+$/, '');
  const headers = {
    apikey: config.anonKey,
    Authorization: `Bearer ${config.anonKey}`,
  };

  const itemResponse = await fetch(
    `${baseUrl}/rest/v1/menu_items?select=*&is_active=eq.true&order=category_name.asc,name.asc`,
    { headers, signal },
  );
  if (!itemResponse.ok) {
    throw new Error('Menu service request failed.');
  }

  const items = ((await itemResponse.json()) as MenuItem[]).filter(
    ({ is_active }) => is_active,
  );
  if (items.length === 0) return [];

  const ids = items.map(({ id }) => id).join(',');
  const optionResponse = await fetch(
    `${baseUrl}/rest/v1/menu_item_options?select=*&menu_item_id=in.(${ids})&is_active=eq.true&order=label.asc`,
    { headers, signal },
  );
  if (!optionResponse.ok) {
    throw new Error('Menu service request failed.');
  }

  const activeItemIds = new Set(items.map(({ id }) => id));
  const options = ((await optionResponse.json()) as MenuItemOption[]).filter(
    ({ is_active, menu_item_id }) => is_active && activeItemIds.has(menu_item_id),
  );
  const optionsByItem = new Map<string, MenuItemOption[]>();
  for (const option of options) {
    const itemOptions = optionsByItem.get(option.menu_item_id) ?? [];
    itemOptions.push(option);
    optionsByItem.set(option.menu_item_id, itemOptions);
  }

  return items.map((item) => ({
    ...item,
    options: optionsByItem.get(item.id) ?? [],
  }));
}
