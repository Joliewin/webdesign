import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabaseClient } from './integrations/supabase/client';
import {
  readStaffOrders,
  updateStaffOrderStatus,
  type OrderStatus,
  type StaffOrder,
} from './integrations/supabase/staff';

type AccessState = 'loading' | 'signed_out' | 'checking' | 'ready' | 'denied' | 'error';
const statuses: OrderStatus[] = ['new', 'preparing', 'ready', 'completed', 'cancelled'];
const serviceError = 'The staff service is temporarily unavailable. Please try again.';

function formatMoney(cents: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

function formatPickup(choice: StaffOrder['pickupChoice'], scheduledAt: string | null) {
  if (choice === 'asap') return 'As soon as possible';
  if (!scheduledAt) return 'Scheduled pickup';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Los_Angeles',
  }).format(new Date(scheduledAt));
}

export default function StaffOrders() {
  const [access, setAccess] = useState<AccessState>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [orderState, setOrderState] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const [pendingStatus, setPendingStatus] = useState<Record<string, OrderStatus>>({});
  const [saving, setSaving] = useState<string | null>(null);

  const loadOrders = useCallback(async (currentSession: Session) => {
    setOrderState('loading');
    try {
      const client = getSupabaseClient();
      const { data: membership, error: membershipError } = await client
        .from('staff_members')
        .select('user_id')
        .eq('user_id', currentSession.user.id)
        .maybeSingle();
      if (membershipError) throw new Error(serviceError);
      if (!membership) {
        await client.auth.signOut();
        setSession(null);
        setOrders([]);
        setAccess('denied');
        setOrderState('empty');
        return;
      }
      const result = await readStaffOrders(client);
      setOrders(result);
      setPendingStatus({});
      setOrderState(result.length ? 'ready' : 'empty');
      setAccess('ready');
      setMessage('');
    } catch {
      setOrderState('error');
      setAccess('error');
      setMessage(serviceError);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let initialSessionResolved = false;
    let unsubscribe: (() => void) | undefined;
    void Promise.resolve().then(() => {
      const client = getSupabaseClient();
      const { data: subscription } = client.auth.onAuthStateChange((_event, nextSession) => {
        if (!active) return;
        if (!initialSessionResolved) return;
        setSession(nextSession);
        if (nextSession) {
          setAccess('checking');
          void loadOrders(nextSession);
        } else {
          setAccess('signed_out');
          setOrders([]);
          setOrderState('loading');
        }
      });
      unsubscribe = () => subscription.subscription.unsubscribe();
      return client.auth.getSession();
    }).then((result) => {
      if (!active || !result) return;
      const { data, error } = result;
      initialSessionResolved = true;
      if (error) {
        setAccess('error');
        setMessage(serviceError);
        return;
      }
      setSession(data.session);
      if (data.session) {
        setAccess('checking');
        void loadOrders(data.session);
      } else {
        setAccess('signed_out');
      }
    }).catch(() => {
      if (!active) return;
      setAccess('error');
      setMessage(serviceError);
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [loadOrders]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setAccess('checking');
    try {
      const client = getSupabaseClient();
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      setPassword('');
      if (error || !data.session) {
        setAccess('signed_out');
        setMessage('Sign-in failed. Check your email and password, then try again.');
        return;
      }
      setSession(data.session);
      await loadOrders(data.session);
    } catch {
      setAccess('error');
      setMessage(serviceError);
    }
  }

  async function signOut() {
    try {
      await getSupabaseClient().auth.signOut();
    } finally {
      setSession(null);
      setOrders([]);
      setAccess('signed_out');
      setMessage('');
    }
  }

  async function saveStatus(orderId: string) {
    const status = pendingStatus[orderId];
    if (!status) return;
    setSaving(orderId);
    setMessage('');
    try {
      await updateStaffOrderStatus(getSupabaseClient(), orderId, status);
      setOrders((current) =>
        current.map((order) => order.id === orderId ? { ...order, status } : order),
      );
      setPendingStatus((current) => {
        const next = { ...current };
        delete next[orderId];
        return next;
      });
    } catch {
      setMessage(serviceError);
    } finally {
      setSaving(null);
    }
  }

  return (
    <section aria-labelledby="staff-title" className="staff-panel">
      <p className="hero__overline">Yunnan Tasty Garden</p>
      <h1 id="staff-title">Staff orders</h1>
      {message && <p role="alert" className="staff-message">{message}</p>}

      {(access === 'loading' || access === 'checking') && (
        <p role="status" aria-live="polite">Checking staff access…</p>
      )}
      {access === 'error' && (
        <button className="text-action" type="button" onClick={() => {
          if (session) void loadOrders(session);
          else setAccess('signed_out');
        }}>
          Try again
        </button>
      )}
      {access === 'denied' && (
        <div role="alert">
          <p>This account is not authorized for staff orders.</p>
          <button className="text-action" type="button" onClick={() => setAccess('signed_out')}>
            Return to staff sign-in
          </button>
        </div>
      )}
      {access === 'signed_out' && (
        <form className="staff-login" onSubmit={(event) => void signIn(event)}>
          <p>Sign in with your staff account to view and update pickup orders.</p>
          <label>
            Email
            <input
              autoComplete="username"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              type="password"
              required
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button className="primary-action" type="submit">Sign in</button>
        </form>
      )}
      {access === 'ready' && (
        <>
          <div className="staff-toolbar">
            <p>Signed in as {session?.user.email}</p>
            <button className="text-action" type="button" onClick={() => void signOut()}>
              Sign out
            </button>
            <button
              className="text-action"
              type="button"
              onClick={() => session && void loadOrders(session)}
            >
              Refresh orders
            </button>
          </div>
          {orderState === 'loading' && <p role="status">Loading orders…</p>}
          {orderState === 'empty' && <p role="status">There are no pickup orders yet.</p>}
          {orderState === 'error' && <p role="alert">Orders could not be loaded.</p>}
          {orderState === 'ready' && (
            <div className="staff-orders">
              {orders.map((order) => (
                <article className="staff-order" key={order.id}>
                  <header className="staff-order__header">
                    <h2>Order {order.confirmationNumber}</h2>
                    <p>{new Date(order.submittedAt).toLocaleString()}</p>
                  </header>
                  <p><strong>{order.customerName}</strong> · {order.customerPhone}</p>
                  {order.customerEmail && <p>{order.customerEmail}</p>}
                  <p>Pickup: {formatPickup(order.pickupChoice, order.scheduledAt)}</p>
                  <ul>
                    {order.items.map((line) => (
                      <li key={line.id}>
                        {line.quantity} × {line.name} — {formatMoney(line.unitPriceCents)}
                        {Array.isArray(line.selectedOptions) && line.selectedOptions.length > 0 && (
                          <ul>
                            {line.selectedOptions.map((option, index) => {
                              if (!option || typeof option !== 'object' || Array.isArray(option)) {
                                return null;
                              }
                              const label = 'label' in option && typeof option.label === 'string'
                                ? option.label
                                : 'Selected option';
                              return <li key={`${line.id}-${index}`}>{label}</li>;
                            })}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                  {order.notes && <p className="staff-order__notes">Notes: {order.notes}</p>}
                  <div className="staff-status">
                    <label>
                      Status
                      <select
                        aria-label={`Status for order ${order.confirmationNumber}`}
                        value={pendingStatus[order.id] ?? order.status}
                        onChange={(event) => setPendingStatus((current) => ({
                          ...current,
                          [order.id]: event.target.value as OrderStatus,
                        }))}
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="primary-action"
                      type="button"
                      disabled={!pendingStatus[order.id] || saving === order.id}
                      onClick={() => void saveStatus(order.id)}
                    >
                      {saving === order.id ? 'Saving…' : 'Save status'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
