import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import type { MenuEntry } from './integrations/supabase/menu';

const { readMenu, submitOrder } = vi.hoisted(() => ({
  readMenu: vi.fn(),
  submitOrder: vi.fn(),
}));
vi.mock('./integrations/supabase/menu', () => ({ readActiveMenu: readMenu }));
vi.mock('./integrations/supabase/orders', () => ({
  lineUnitPrice: (line: { item: MenuEntry; optionIds: string[] }) =>
    line.item.price_cents + line.item.options
      .filter((option) => line.optionIds.includes(option.id) && option.option_kind === 'add_on')
      .reduce((sum, option) => sum + option.price_delta_cents, 0),
  submitPickupOrder: submitOrder,
}));

const item: MenuEntry = {
  id: 'noodle-1',
  category_name: 'Noodles',
  name: 'Test Noodle Bowl',
  description: 'A test dish',
  price_cents: 1200,
  is_active: true,
  created_at: '',
  updated_at: '',
  options: [
    {
      id: 'spice-mild',
      menu_item_id: 'noodle-1',
      option_kind: 'spice',
      label: 'Mild',
      price_delta_cents: 0,
      is_active: true,
      created_at: '',
    },
    {
      id: 'addon-tofu',
      menu_item_id: 'noodle-1',
      option_kind: 'add_on',
      label: 'Add tofu',
      price_delta_cents: 250,
      is_active: true,
      created_at: '',
    },
  ],
};

beforeEach(() => {
  readMenu.mockReset().mockResolvedValue([item]);
  submitOrder.mockReset();
});

async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /^Menu$/ }));
  await screen.findByRole('heading', { name: 'Test Noodle Bowl' });
}

async function openOrder(user: ReturnType<typeof userEvent.setup>) {
  await user.click(within(screen.getByRole('group', { name: 'Customer actions' }))
    .getByRole('button', { name: /^Order Now/ }));
}

describe('pickup cart and checkout', () => {
  it('merges matching options, separates different selections, and enforces the per-selection limit', async () => {
    const user = userEvent.setup();
    await openMenu(user);
    const add = screen.getByRole('button', { name: /^Add \+/ });
    await user.click(screen.getByRole('radio', { name: 'Mild' }));
    await user.click(add);
    await user.click(add);
    await user.click(screen.getByRole('checkbox', { name: /Add tofu/ }));
    await user.click(add);
    await openOrder(user);
    expect(screen.getAllByRole('spinbutton', { name: 'Quantity for Test Noodle Bowl' }))
      .toHaveLength(2);
    expect(screen.getAllByRole('spinbutton', { name: 'Quantity for Test Noodle Bowl' })[0])
      .toHaveValue(2);
    expect(screen.getAllByRole('spinbutton', { name: 'Quantity for Test Noodle Bowl' })[1])
      .toHaveValue(1);
    await user.clear(screen.getAllByRole('spinbutton')[1]);
    await user.type(screen.getAllByRole('spinbutton')[1], '20');
    await user.click(screen.getByRole('button', { name: 'Close your order' }));
    await user.click(add);
    expect(screen.getByText(/maximum of 20 per selection/)).toBeInTheDocument();
    await openOrder(user);
    expect(screen.getAllByRole('spinbutton')[1]).toHaveValue(20);
    expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
  }, 15000);

  it('preserves cart, selected options, and contact draft across customer navigation and search', async () => {
    const user = userEvent.setup();
    await openMenu(user);
    await user.click(screen.getByRole('radio', { name: 'Mild' }));
    await user.click(screen.getByRole('button', { name: /^Add \+/ }));
    await openOrder(user);
    await user.type(screen.getByRole('textbox', { name: /Name/ }), 'Synthetic draft');
    await user.click(screen.getByRole('button', { name: 'Close your order' }));
    await user.type(screen.getByRole('searchbox'), 'not-found');
    expect(screen.getByText('No dishes or categories found. Try another search.')).toBeInTheDocument();
    await user.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: 'Our Story' }));
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await openOrder(user);
    expect(screen.getByRole('textbox', { name: /Name/ })).toHaveValue('Synthetic draft');
    expect(screen.getByRole('spinbutton', { name: /Quantity/ })).toHaveValue(1);
    await user.click(screen.getByRole('button', { name: 'Close your order' }));
    await user.clear(screen.getByRole('searchbox'));
    expect(screen.getByRole('radio', { name: 'Mild' })).toBeChecked();
    expect(submitOrder).not.toHaveBeenCalled();
  }, 15000);

  it('builds a configurable cart, updates quantity, and confirms only after persistence', async () => {
    submitOrder.mockResolvedValue({
      orderId: 'saved-order',
      confirmationNumber: 'A1B2C3D4E5F6',
      duplicate: false,
    });
    const user = userEvent.setup();
    await openMenu(user);

    await user.click(screen.getByRole('radio', { name: 'Mild' }));
    await user.click(screen.getByRole('checkbox', { name: /Add tofu/ }));
    await user.click(screen.getByRole('button', { name: /^Add \+/ }));
    await openOrder(user);
    await user.click(screen.getByRole('button', { name: 'Increase quantity for Test Noodle Bowl' }));
    expect(screen.getAllByText('$29.00')).toHaveLength(2);

    await user.type(screen.getByRole('textbox', { name: /Name/ }), 'Test Customer');
    await user.type(screen.getByRole('textbox', { name: /Phone/ }), '5550100020');
    await user.click(screen.getByRole('button', { name: 'Submit pickup order' }));

    await waitFor(() => expect(submitOrder).toHaveBeenCalledTimes(1));
    expect(submitOrder.mock.calls[0][0]).toMatchObject({
      customer: { name: 'Test Customer', phone: '5550100020' },
      pickup: { choice: 'asap' },
      items: [{ menuItemId: 'noodle-1', quantity: 2, optionIds: ['spice-mild', 'addon-tofu'] }],
    });
    expect(await screen.findByRole('heading', { name: 'Thank you.' })).toBeInTheDocument();
    expect(screen.getByText('A1B2C3D4E5F6')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start another order' }));
    await openOrder(user);
    expect(screen.getByText('Your order is empty. Add a dish to get started.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Name/ })).toHaveValue('');
  }, 15000);

  it('never shows an order confirmation when persistence fails', async () => {
    submitOrder.mockRejectedValue(new Error('Order submission is temporarily unavailable.'));
    const user = userEvent.setup();
    await openMenu(user);
    await user.click(screen.getByRole('button', { name: /^Add \+/ }));
    await openOrder(user);
    await user.type(screen.getByRole('textbox', { name: /Name/ }), 'Test Customer');
    await user.type(screen.getByRole('textbox', { name: /Phone/ }), '5550100020');
    await user.click(screen.getByRole('button', { name: 'Submit pickup order' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Order submission is temporarily unavailable.',
    );
    expect(screen.queryByRole('heading', { name: 'Thank you.' })).not.toBeInTheDocument();
  });

  it('allows removing a cart line before checkout', async () => {
    const user = userEvent.setup();
    await openMenu(user);
    await user.click(screen.getByRole('button', { name: /^Add \+/ }));
    await openOrder(user);
    expect(screen.getByRole('spinbutton', { name: 'Quantity for Test Noodle Bowl' }))
      .toHaveValue(1);
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.getByText('Your order is empty. Add a dish to get started.')).toBeInTheDocument();
  });

  it('submits a scheduled pickup with optional contact details', async () => {
    submitOrder.mockResolvedValue({ orderId: 'saved', confirmationNumber: 'ABC123', duplicate: false });
    const user = userEvent.setup();
    await openMenu(user);
    await user.click(screen.getByRole('checkbox', { name: /Add tofu/ }));
    await user.click(screen.getByRole('checkbox', { name: /Add tofu/ }));
    await user.click(screen.getByRole('button', { name: /^Add \+/ }));
    await openOrder(user);
    await user.click(screen.getByRole('button', { name: 'Increase quantity for Test Noodle Bowl' }));
    await user.click(screen.getByRole('button', { name: 'Decrease quantity for Test Noodle Bowl' }));
    await user.type(screen.getByRole('textbox', { name: /Name/ }), 'Customer');
    await user.type(screen.getByRole('textbox', { name: /Phone/ }), '5550100020');
    await user.type(screen.getByLabelText('Email (optional)'), 'customer@example.test');
    await user.type(screen.getByLabelText('Order notes (optional)'), 'No onions');
    await user.click(screen.getByRole('radio', { name: 'Schedule a pickup' }));
    await user.type(screen.getByLabelText('Pickup date and time (Pacific time)'), '2027-01-01T18:00');
    await user.click(screen.getByRole('button', { name: 'Submit pickup order' }));
    await waitFor(() => expect(submitOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: expect.objectContaining({ email: 'customer@example.test', notes: 'No onions' }),
        pickup: { choice: 'scheduled', scheduledAt: '2027-01-02T02:00:00.000Z' },
      }),
      expect.anything(),
    ));
  }, 15000);
});
