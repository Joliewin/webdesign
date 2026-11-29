import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MenuEntry } from './integrations/supabase/menu';
import App from './App';

const { readMenu } = vi.hoisted(() => ({ readMenu: vi.fn() }));
vi.mock('./integrations/supabase/menu', () => ({ readActiveMenu: readMenu }));

const syntheticItem: MenuEntry = {
  id: 'item-1',
  category_name: '[SYNTHETIC TEST DATA — NOT VERIFIED]',
  name: '[TEST ONLY] <img src=x onerror=alert(1)>',
  description: 'Synthetic local fixture',
  price_cents: 1234,
  is_active: true,
  created_at: '',
  updated_at: '',
  options: [{
    id: 'option-1',
    menu_item_id: 'item-1',
    option_kind: 'spice',
    label: '<script>not executable</script>',
    price_delta_cents: 0,
    is_active: true,
    created_at: '',
  }],
};

beforeEach(() => readMenu.mockReset());

describe('customer menu', () => {
  it('renders active menu content safely', async () => {
    readMenu.mockResolvedValue([syntheticItem]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Menu' }));

    expect(await screen.findByRole('heading', {
      name: '[TEST ONLY] <img src=x onerror=alert(1)>',
    })).toBeInTheDocument();
    expect(screen.getByText('<script>not executable</script>')).toBeInTheDocument();
    expect(document.querySelector('img, script')).toBeNull();
    expect(screen.getByText('$12.34')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menu categories' })).toBeInTheDocument();
  });

  it('searches live names, descriptions, and categories without rendering HTML', async () => {
    readMenu.mockResolvedValue([syntheticItem, {
      ...syntheticItem, id: 'item-2', name: 'Another dish', category_name: 'Other category',
      description: 'Fresh greens', options: [],
    }]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await screen.findByRole('searchbox', { name: 'Search the menu' });
    const search = screen.getByRole('searchbox', { name: 'Search the menu' });
    await user.type(search, '<img');
    expect(screen.getByText('1 item found')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Another dish' })).not.toBeInTheDocument();
    expect(document.querySelector('img, script')).toBeNull();
    await user.clear(search);
    await user.type(search, 'FRESH');
    expect(screen.getByRole('heading', { name: 'Another dish' })).toBeInTheDocument();
    await user.clear(search);
    expect(screen.getByText('2 menu items')).toBeInTheDocument();
  }, 15000);

  it('discloses live category links, keeps category names inert, and restores focus on Escape', async () => {
    const category = '<img src=x onerror=alert(1)>';
    readMenu.mockResolvedValue([syntheticItem, {
      ...syntheticItem, id: 'item-2', name: 'Another dish', category_name: category, options: [],
    }]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Menu' }));

    const toggle = await screen.findByRole('button', { name: /^Browse a category/ });
    const categories = screen.getByRole('navigation', { name: 'Menu categories' });
    expect(toggle).toHaveAttribute('aria-controls', categories.id);
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.tab();
    expect(within(categories).getByRole('link', { name: syntheticItem.category_name })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();

    await user.keyboard('{Enter}');
    await user.click(within(categories).getByRole('link', { name: category }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAccessibleName(`Browse a category ${category}`);
    expect(screen.getByRole('region', { name: category })).toHaveFocus();
    expect(document.querySelector('img')).toBeNull();

    await user.click(toggle);
    const search = screen.getByRole('searchbox');
    await user.click(search);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.type(search, 'not-a-matching-category');
    expect(toggle).toBeDisabled();
    expect(toggle).toHaveAccessibleName('Browse a category No matching categories');
  });

});
