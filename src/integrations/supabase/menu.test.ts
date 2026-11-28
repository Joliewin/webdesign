import { afterEach, describe, expect, it, vi } from 'vitest';
import { readActiveMenu } from './menu';

const item = {
  id: 'item-1',
  category_name: 'Noodles',
  name: 'Test noodles',
  description: 'Test description',
  price_cents: 1250,
  is_active: true,
  created_at: '',
  updated_at: '',
};

const option = {
  id: 'option-1',
  menu_item_id: 'item-1',
  option_kind: 'spice',
  label: 'Mild',
  price_delta_cents: 0,
  is_active: true,
  created_at: '',
};

afterEach(() => vi.unstubAllGlobals());

describe('readActiveMenu', () => {
  it('reads active items and their active options from the public data API', async () => {
    const inactiveItem = { ...item, id: 'item-2', is_active: false };
    const inactiveOption = { ...option, id: 'option-2', is_active: false };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [item, inactiveItem] })
      .mockResolvedValueOnce({ ok: true, json: async () => [option, inactiveOption] });
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      readActiveMenu({ url: 'http://localhost:54321/', anonKey: 'public-test-key' }),
    ).resolves.toEqual([{ ...item, options: [option] }]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('is_active=eq.true');
    expect(fetchMock.mock.calls[1][0]).toContain('menu_item_id=in.(item-1)');
    expect(fetchMock.mock.calls[1][0]).toContain('is_active=eq.true');
    expect(fetchMock.mock.calls[0][1].headers.apikey).toBe('public-test-key');
  });

  it('does not request options when no active items are returned', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      readActiveMenu({ url: 'http://localhost:54321', anonKey: 'public-test-key' }),
    ).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns a generic error when the service rejects a request', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      text: async () => 'sensitive backend details',
    }));

    await expect(
      readActiveMenu({ url: 'http://localhost:54321', anonKey: 'public-test-key' }),
    ).rejects.toThrow('Menu service request failed.');
  });

  it('refuses insecure remote API endpoints', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      readActiveMenu({ url: 'http://menu.example.com', anonKey: 'public-test-key' }),
    ).rejects.toThrow('Menu service request failed.');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
