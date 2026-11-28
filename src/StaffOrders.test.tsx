import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StaffOrders from './StaffOrders';
import type { StaffOrder } from './integrations/supabase/staff';

const { getClient, signIn, signOut, getSession, readOrders, updateStatus, membership } = vi.hoisted(() => ({
  getClient: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  readOrders: vi.fn(),
  updateStatus: vi.fn(),
  membership: vi.fn(),
}));

vi.mock('./integrations/supabase/client', () => ({ getSupabaseClient: getClient }));
vi.mock('./integrations/supabase/staff', () => ({
  readStaffOrders: readOrders,
  updateStaffOrderStatus: updateStatus,
}));

const session = { user: { id: 'staff-1', email: 'staff@example.test' }, access_token: 'test' };
const order: StaffOrder = {
  id: 'order-1',
  confirmationNumber: 'A1B2C3D4E5F6',
  customerName: '<img src=x onerror=alert(1)>',
  customerPhone: '5550100010',
  customerEmail: null,
  notes: '<script>unsafe()</script>',
  pickupChoice: 'asap',
  scheduledAt: null,
  submittedAt: '2026-11-28T06:00:00.000Z',
  status: 'new',
  items: [{
    id: 'line-1',
    name: 'Synthetic test dish',
    unitPriceCents: 1250,
    quantity: 2,
    selectedOptions: [{ label: '<b>mild</b>' }],
  }],
};

function client() {
  return {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
      getSession,
      signInWithPassword: signIn,
      signOut,
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: membership }),
      }),
    }),
  };
}

beforeEach(() => {
  getClient.mockReset().mockReturnValue(client());
  getSession.mockReset().mockResolvedValue({ data: { session: null }, error: null });
  membership.mockReset().mockResolvedValue({ data: { user_id: 'staff-1' }, error: null });
  signIn.mockReset().mockResolvedValue({ data: { session }, error: null });
  signOut.mockReset().mockResolvedValue({ error: null });
  readOrders.mockReset().mockResolvedValue([order]);
  updateStatus.mockReset().mockResolvedValue(undefined);
});

describe('staff order access and management', () => {
  it('shows a sign-in form without requesting orders for an anonymous visitor', async () => {
    render(<StaffOrders />);
    expect(await screen.findByRole('heading', { name: 'Staff orders' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(readOrders).not.toHaveBeenCalled();
  });

  it('denies a valid Auth user who is not in the staff allowlist', async () => {
    membership.mockResolvedValue({ data: null, error: null });
    const user = userEvent.setup();
    render(<StaffOrders />);
    await user.type(await screen.findByLabelText('Email'), 'intruder@example.test');
    await user.type(screen.getByLabelText('Password'), 'not-a-real-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This account is not authorized for staff orders.',
    );
    expect(readOrders).not.toHaveBeenCalled();
    expect(signOut).toHaveBeenCalled();
  });

  it('does not expose provider diagnostics for failed authentication', async () => {
    signIn.mockResolvedValue({
      data: { session: null },
      error: new Error('auth internal token diagnostic'),
    });
    const user = userEvent.setup();
    render(<StaffOrders />);
    await user.type(await screen.findByLabelText('Email'), 'staff@example.test');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sign-in failed. Check your email and password, then try again.',
    );
    expect(screen.queryByText('auth internal token diagnostic')).not.toBeInTheDocument();
  });

  it('shows an accessible empty state when staff has no orders', async () => {
    getSession.mockResolvedValue({ data: { session }, error: null });
    readOrders.mockResolvedValue([]);
    render(<StaffOrders />);
    expect(await screen.findByText('There are no pickup orders yet.'))
      .toHaveAttribute('role', 'status');
  });

  it('shows a generic accessible error when order loading fails', async () => {
    getSession.mockResolvedValue({ data: { session }, error: null });
    readOrders.mockRejectedValue(new Error('database password leaked'));
    render(<StaffOrders />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The staff service is temporarily unavailable. Please try again.',
    );
    expect(screen.queryByText('database password leaked')).not.toBeInTheDocument();
  });

  it('renders stored customer content inertly and persists a status change', async () => {
    const user = userEvent.setup();
    render(<StaffOrders />);
    await user.type(await screen.findByLabelText('Email'), 'staff@example.test');
    await user.type(screen.getByLabelText('Password'), 'synthetic-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Order A1B2C3D4E5F6' }))
      .toBeInTheDocument();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(screen.getByText(/Notes: <script>unsafe\(\)<\/script>/)).toBeInTheDocument();
    expect(screen.getByText('<b>mild</b>')).toBeInTheDocument();
    expect(document.querySelector('script, img')).toBeNull();

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Status for order A1B2C3D4E5F6' }),
      'preparing',
    );
    await user.click(screen.getByRole('button', { name: 'Save status' }));
    await waitFor(() => expect(updateStatus).toHaveBeenCalledWith(
      expect.anything(),
      'order-1',
      'preparing',
    ));
    expect(screen.getByRole('combobox', { name: 'Status for order A1B2C3D4E5F6' }))
      .toHaveValue('preparing');
  });

  it('keeps the previous status and reports a save failure', async () => {
    updateStatus.mockRejectedValue(new Error('private backend diagnostic'));
    const user = userEvent.setup();
    render(<StaffOrders />);
    await user.type(await screen.findByLabelText('Email'), 'staff@example.test');
    await user.type(screen.getByLabelText('Password'), 'synthetic-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByRole('heading', { name: 'Order A1B2C3D4E5F6' });
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Status for order A1B2C3D4E5F6' }),
      'ready',
    );
    await user.click(screen.getByRole('button', { name: 'Save status' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The staff service is temporarily unavailable. Please try again.',
    );
    expect(screen.queryByText('private backend diagnostic')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Status for order A1B2C3D4E5F6' }))
      .toHaveValue('ready');
  });
});
