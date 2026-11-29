import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { MenuEntry } from './integrations/supabase/menu';
import {
  lineUnitPrice,
  submitPickupOrder,
  type CartLine,
  type OrderConfirmation,
} from './integrations/supabase/orders';
import { localTimeInZone } from './pickup-time';
import { formatPrice } from './menu-price';

interface CustomerOrderProps {
  items: MenuEntry[];
  isVisible: boolean;
  orderRequest?: number;
  onCartCountChange?: (count: number) => void;
}

function createKey() {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('Secure order submission is unavailable in this browser.');
  }
  return globalThis.crypto.randomUUID();
}

export default function CustomerOrder({ items, isVisible, orderRequest = 0, onCartCountChange }: CustomerOrderProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categoryNavigationOpen, setCategoryNavigationOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const categoryToggle = useRef<HTMLButtonElement>(null);
  const categoryNavigation = useRef<HTMLElement>(null);
  const menuGroups = useMemo(() => {
    const groups = new Map<string, { id: string; name: string; dishes: MenuEntry[] }>();
    for (const item of items) {
      const group = groups.get(item.category_name);
      if (group) {
        group.dishes.push(item);
      } else {
        groups.set(item.category_name, {
          id: `menu-group-${item.id}`, name: item.category_name, dishes: [item],
        });
      }
    }
    return [...groups.values()];
  }, [items]);
  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return items;
    return items.filter((item) =>
      `${item.name} ${item.description ?? ''} ${item.category_name}`
        .toLocaleLowerCase().includes(query),
    );
  }, [items, search]);
  const visibleGroups = useMemo(() => {
    if (filteredItems === items) return menuGroups;
    const matchingItems = new Set(filteredItems);
    return menuGroups.map((group) => ({
      ...group, dishes: group.dishes.filter((item) => matchingItems.has(item)),
    })).filter(({ dishes }) => dishes.length);
  }, [filteredItems, items, menuGroups]);
  const activeCategory = visibleGroups.find(({ id }) => id === selectedCategory)?.id ??
    visibleGroups[0]?.id ?? '';
  const [cart, setCart] = useState<CartLine[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string[]>>({});
  const [customer, setCustomer] = useState({ name: '', phone: '', email: '', notes: '' });
  const [pickupChoice, setPickupChoice] = useState<'asap' | 'scheduled'>('asap');
  const [scheduledLocal, setScheduledLocal] = useState('');
  const [submissionKey, setSubmissionKey] = useState('');
  const [submissionState, setSubmissionState] = useState<
    'idle' | 'submitting' | 'error' | 'confirmed'
  >('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const handledOrderRequest = useRef(0);
  const [addedMessage, setAddedMessage] = useState('');
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  useEffect(() => {
    onCartCountChange?.(cartCount);
  }, [cartCount, onCartCountChange]);

  useEffect(() => {
    if (!isVisible || !orderRequest || handledOrderRequest.current === orderRequest) return;
    handledOrderRequest.current = orderRequest;
    if (confirmation) {
      confirmationHeading.current?.focus();
      confirmationHeading.current?.scrollIntoView?.({ block: 'nearest' });
    } else if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
  }, [confirmation, isVisible, orderRequest]);

  useEffect(() => {
    if (!isVisible && dialog.current?.open) dialog.current.close();
  }, [isVisible]);

  useEffect(() => {
    if (!confirmation || !confirmationHeading.current?.getClientRects().length) return;
    confirmationHeading.current.focus({ preventScroll: true });
    confirmationHeading.current.scrollIntoView?.({ block: 'nearest' });
  }, [confirmation]);

  useEffect(() => {
    if (!isVisible || confirmation || !visibleGroups.length) return;
    const updateActiveCategory = () => {
      const mobile = window.matchMedia('(max-width: 700px)').matches;
      const threshold = mobile ? (sidebar.current?.getBoundingClientRect().bottom ?? 158) + 12 : 100;
      let activeId = visibleGroups[0].id;
      for (const { id } of visibleGroups) {
        const group = document.getElementById(id);
        if (group && group.getBoundingClientRect().top <= threshold) activeId = id;
      }
      setSelectedCategory(activeId);
    };
    updateActiveCategory();
    window.addEventListener('scroll', updateActiveCategory, { passive: true });
    window.addEventListener('resize', updateActiveCategory);
    return () => {
      window.removeEventListener('scroll', updateActiveCategory);
      window.removeEventListener('resize', updateActiveCategory);
    };
  }, [confirmation, isVisible, visibleGroups]);

  useEffect(() => {
    const navigation = categoryNavigation.current;
    const active = navigation?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!isVisible || !navigation || !active || !navigation.getClientRects().length) return;
    if (categoryNavigationOpen && navigation.getBoundingClientRect().bottom > window.innerHeight) {
      window.scrollBy({
        top: navigation.getBoundingClientRect().bottom - window.innerHeight,
        behavior: 'instant',
      });
    }
    const containerBounds = navigation.getBoundingClientRect();
    const itemBounds = active.getBoundingClientRect();
    if (itemBounds.top < containerBounds.top) {
      navigation.scrollTop -= containerBounds.top - itemBounds.top;
    } else if (itemBounds.bottom > containerBounds.bottom) {
      navigation.scrollTop += itemBounds.bottom - containerBounds.bottom;
    }
  }, [activeCategory, categoryNavigationOpen, isVisible, visibleGroups]);

  const updateCustomer = (field: keyof typeof customer, value: string) => {
    setCustomer((current) => ({ ...current, [field]: value }));
    setSubmissionKey('');
  };

  const toggleOption = (itemId: string, optionId: string, kind: string, checked: boolean) => {
    setSelectedOptions((current) => {
      const choices = current[itemId] ?? [];
      const item = items.find(({ id }) => id === itemId);
      let next: string[];
      if (kind === 'spice') {
        next = checked
          ? [...choices.filter((id) => !item?.options.some(
            (candidate) => candidate.id === id && candidate.option_kind === 'spice',
          )), optionId]
          : choices.filter((id) => id !== optionId);
      } else {
        next = checked
          ? [...choices, optionId]
          : choices.filter((id) => id !== optionId);
      }
      return { ...current, [itemId]: next };
    });
    setSubmissionKey('');
  };

  const addToCart = (item: MenuEntry, source: HTMLElement) => {
    const optionIds = selectedOptions[item.id] ?? [];
    const matches = (line: CartLine) =>
      line.item.id === item.id &&
      line.optionIds.length === optionIds.length &&
      optionIds.every((id) => line.optionIds.includes(id));
    if (cart.some((line) => matches(line) && line.quantity >= 20)) {
      setAddedMessage(`${item.name} is already at the maximum of 20 per selection.`);
      return;
    }
    const lineId = createKey();
    setCart((current) => {
      const existing = current.find(matches);
      if (existing) {
        return current.map((line) => line.lineId === existing.lineId
          ? { ...line, quantity: Math.min(20, line.quantity + 1) }
          : line);
      }
      return [...current, { lineId, item, quantity: 1, optionIds }];
    });
    setSubmissionKey('');
    setAddedMessage(`${item.name} added to Your Order. ${cartCount + 1} ${cartCount === 0 ? 'item' : 'items'} in your order.`);
    const target = document.getElementById('floating-order-action');
    if (target && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof source.animate === 'function') {
      const from = source.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      const token = document.createElement('span');
      token.className = 'order-flying-item';
      token.setAttribute('aria-hidden', 'true');
      token.textContent = '+1';
      token.style.left = `${from.left + from.width / 2}px`;
      token.style.top = `${from.top + from.height / 2}px`;
      document.body.appendChild(token);
      const animation = token.animate([
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${to.left + to.width / 2 - from.left - from.width / 2}px), calc(-50% + ${to.top + to.height / 2 - from.top - from.height / 2}px)) scale(.7)`, opacity: 0.85 },
      ], { duration: 800, easing: 'ease-in-out' });
      void animation.finished.then(() => token.remove(), () => token.remove());
    }
  };

  const setQuantity = (lineId: string, quantity: number) => {
    setCart((current) => current.map((line) =>
      line.lineId === lineId ? { ...line, quantity: Math.max(1, Math.min(20, quantity)) } : line,
    ));
    setSubmissionKey('');
  };

  const totalCents = cart.reduce(
    (sum, line) => sum + lineUnitPrice(line) * line.quantity,
    0,
  );
  const isSubmitting = submissionState === 'submitting';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cart.length) {
      setSubmissionState('error');
      setErrorMessage('Add at least one menu item before submitting your order.');
      return;
    }
    setSubmissionState('submitting');
    setErrorMessage('');
    const key = submissionKey || createKey();
    setSubmissionKey(key);
    try {
      const pickup = pickupChoice === 'asap'
        ? { choice: 'asap' as const }
        : {
          choice: 'scheduled' as const,
          scheduledAt: localTimeInZone(scheduledLocal, 'America/Los_Angeles'),
        };
      const result = await submitPickupOrder(
        {
          idempotencyKey: key,
          customer: {
            name: customer.name.trim(),
            phone: customer.phone.trim(),
            ...(customer.email.trim() && { email: customer.email.trim() }),
            ...(customer.notes && { notes: customer.notes }),
          },
          pickup,
          items: cart.map(({ item, quantity, optionIds }) => ({
            menuItemId: item.id,
            quantity,
            optionIds,
          })),
        },
        {
          url: import.meta.env.VITE_SUPABASE_URL ?? '',
          anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
        },
      );
      dialog.current?.close();
      setCart([]);
      setConfirmation(result);
      setSubmissionState('confirmed');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'We could not submit your order. Please try again.',
      );
      setSubmissionState('error');
    }
  };

  const startAnotherOrder = () => {
    setCart([]);
    setSelectedOptions({});
    setCustomer({ name: '', phone: '', email: '', notes: '' });
    setPickupChoice('asap');
    setScheduledLocal('');
    setSubmissionKey('');
    setConfirmation(null);
    setErrorMessage('');
    setSubmissionState('idle');
  };

  if (confirmation) {
    return (
      <div className="order-builder">
        <section aria-labelledby="order-confirmation-heading" className="order-confirmation" role="status">
          <p className="hero__overline">Pickup order received</p>
          <h2 id="order-confirmation-heading" ref={confirmationHeading} tabIndex={-1}>Thank you.</h2>
          <p>Your order is recorded. Show this confirmation number when you arrive:</p>
          <p className="confirmation-number">{confirmation.confirmationNumber}</p>
          <button className="text-action" onClick={startAnotherOrder} type="button">
            Start another order
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="order-builder">
      <div className="menu-catalog">
      <aside
        aria-label="Find a dish"
        className={`menu-sidebar${categoryNavigationOpen ? ' menu-sidebar--categories-open' : ''}`}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setCategoryNavigationOpen(false);
        }}
        onKeyDown={(event) => {
          if (categoryNavigationOpen && event.key === 'Escape') {
            setCategoryNavigationOpen(false);
            categoryToggle.current?.focus();
          }
        }}
        ref={sidebar}
      >
      <div className="menu-tools">
        <div className="menu-search-field">
          <label className="menu-search-label" htmlFor="menu-search">Search the menu</label>
          <div className="menu-search-wrap">
            <input
              autoComplete="off"
              className="menu-search"
              id="menu-search"
              onChange={(event) => setSearch(event.currentTarget.value)}
              onFocus={() => setCategoryNavigationOpen(false)}
              placeholder="Search dishes or categories"
              ref={searchInput}
              type="search"
              value={search}
            />
            {search && (
              <button
                aria-label="Clear menu search"
                className="menu-search-clear"
                onClick={() => {
                  setSearch('');
                  searchInput.current?.focus();
                }}
                type="button"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div className="menu-mobile-category-field">
          <span className="menu-mobile-category-label" id="menu-category-label">Browse a category</span>
          <button
            aria-controls="menu-category-navigation"
            aria-expanded={categoryNavigationOpen}
            aria-labelledby="menu-category-label menu-category-value"
            className="menu-mobile-category"
            disabled={!visibleGroups.length}
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              setCategoryNavigationOpen((open) => !open);
            }}
            ref={categoryToggle}
            type="button"
          >
            <span id="menu-category-value">
              {visibleGroups.find(({ id }) => id === activeCategory)?.name ?? 'No matching categories'}
            </span>
          </button>
        </div>
      </div>
      <nav aria-label="Menu categories" className="menu-categories" id="menu-category-navigation" ref={categoryNavigation}>
        {visibleGroups.map(({ id, name }) => (
          <a
            aria-current={activeCategory === id ? 'location' : undefined}
            href={`#${id}`}
            key={id}
             onClick={(event) => {
               const group = document.getElementById(id);
               setSelectedCategory(id);
               setCategoryNavigationOpen(false);
               group?.focus({ preventScroll: true });
               if (categoryNavigationOpen && group && sidebar.current && categoryToggle.current?.getClientRects().length) {
                 event.preventDefault();
                 const stickyTop = Number.parseFloat(getComputedStyle(sidebar.current).top);
                 window.scrollBy({
                   top: group.getBoundingClientRect().top - stickyTop - sidebar.current.offsetHeight,
                   behavior: 'instant',
                 });
               }
             }}
          >
            {name}
          </a>
        ))}
      </nav>
      </aside>
      <div className="menu-dishes">
      <p aria-live="polite" className="menu-results-status" role="status">
        {search ? `${filteredItems.length} ${filteredItems.length === 1 ? 'item' : 'items'} found` : `${items.length} menu items`}
      </p>
      {filteredItems.length === 0 && (
        <p className="menu-state" role="status">No dishes or categories found. Try another search.</p>
      )}
       {visibleGroups.map(({ id, name, dishes }) => (
         <section aria-labelledby={`${id}-heading`} className="menu-group" id={id} key={id} tabIndex={-1}>
           <h2 className="menu-group__heading" id={`${id}-heading`}>{name}</h2>
           <div className="menu-group__items">
       {dishes.map((item) => (
        <section
          aria-labelledby={`${categoryId(item.category_name)}-${item.id}-heading`}
          className="menu-category"
          id={`${categoryId(item.category_name)}-${item.id}`}
          key={item.id}
        >
           <div className="menu-item__heading menu-dish__heading">
             <h3 id={`${categoryId(item.category_name)}-${item.id}-heading`}>{item.name}</h3>
             <button
               aria-label={`Add +: ${item.name}`}
               className="add-to-order"
               disabled={isSubmitting}
                onClick={(event) => addToCart(item, event.currentTarget)}
               type="button"
             >
               Add +
             </button>
             <span>{formatPrice(item.price_cents)}</span>
          </div>
          {item.description && <p className="menu-item__description">{item.description}</p>}
          <div className="option-picker">
            {(['spice', 'add_on'] as const).map((kind) => {
              const options = item.options.filter((option) => option.option_kind === kind);
              if (!options.length) return null;
              return (
                <fieldset key={kind}>
                  <legend>{kind === 'spice' ? 'Choose a spice level' : 'Add-ons'}</legend>
                  {options.map((option) => {
                    const isSpice = option.option_kind === 'spice';
                    return (
                      <label className="option-choice" key={option.id}>
                        <input
                          checked={(selectedOptions[item.id] ?? []).includes(option.id)}
                          disabled={isSubmitting}
                          name={isSpice ? `spice-${item.id}` : undefined}
                          onChange={(event) => toggleOption(
                            item.id,
                            option.id,
                            kind,
                            event.currentTarget.checked,
                          )}
                          type={isSpice ? 'radio' : 'checkbox'}
                        />
                        <span>{option.label}</span>
                        {option.price_delta_cents > 0 && (
                          <span>+{formatPrice(option.price_delta_cents)}</span>
                        )}
                      </label>
                    );
                  })}
                </fieldset>
              );
            })}
          </div>
        </section>
       ))}
           </div>
         </section>
       ))}
      </div>
      </div>

      <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{addedMessage}</div>
      <dialog aria-labelledby="cart-heading" className="order-dialog" ref={dialog}
        onCancel={(event) => { if (isSubmitting) event.preventDefault(); }}>
      <section aria-labelledby="cart-heading" className="cart-panel">
        <div className="order-dialog__heading">
          <h2 id="cart-heading" tabIndex={-1}>Your order</h2>
          <button aria-label="Close your order" className="order-dialog__close" disabled={isSubmitting}
            onClick={() => dialog.current?.close()} type="button">×</button>
        </div>
        {cart.length === 0 ? (
          <p className="menu-state">Your order is empty. Add a dish to get started.</p>
        ) : (
          <ul className="cart-list">
            {cart.map((line) => (
              <li className="cart-line" key={line.lineId}>
                <div className="menu-item__heading">
                  <h3>{line.item.name}</h3>
                  <span>{formatPrice(lineUnitPrice(line) * line.quantity)}</span>
                </div>
                {line.optionIds.length > 0 && <p>{line.optionIds.map((id) =>
                  line.item.options.find((option) => option.id === id)?.label,
                ).filter(Boolean).join(', ')}</p>}
                <div className="cart-line__controls">
                  <label>
                    <span className="visually-hidden">Quantity</span>
                    <input
                      aria-label={`Quantity for ${line.item.name}`}
                      disabled={isSubmitting}
                      max={20}
                      min={1}
                      onChange={(event) => setQuantity(line.lineId, Number(event.currentTarget.value))}
                      type="number"
                      value={line.quantity}
                    />
                  </label>
                  <button
                    aria-label={`Increase quantity for ${line.item.name}`}
                    className="quantity-action"
                    disabled={isSubmitting || line.quantity >= 20}
                    onClick={() => setQuantity(line.lineId, line.quantity + 1)}
                    type="button"
                  >
                    +
                  </button>
                  <button
                    aria-label={`Decrease quantity for ${line.item.name}`}
                    className="quantity-action"
                    disabled={isSubmitting || line.quantity <= 1}
                    onClick={() => setQuantity(line.lineId, line.quantity - 1)}
                    type="button"
                  >
                    −
                  </button>
                  <button
                    className="text-action"
                    disabled={isSubmitting}
                    onClick={() => {
                      setCart((current) => current.filter(({ lineId }) => lineId !== line.lineId));
                      setSubmissionKey('');
                    }}
                    type="button"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="cart-total"><strong>Subtotal</strong><strong>{formatPrice(totalCents)}</strong></p>

        <form className="checkout-form" onSubmit={submit}>
          <h3>Pickup details</h3>
          <label>
            <span>Name <span aria-hidden="true">*</span></span>
            <input
              autoComplete="name"
              maxLength={100}
              disabled={isSubmitting}
              onChange={(event) => updateCustomer('name', event.currentTarget.value)}
              required
              value={customer.name}
            />
          </label>
          <label>
            <span>Phone <span aria-hidden="true">*</span></span>
            <input
              autoComplete="tel"
              maxLength={32}
              disabled={isSubmitting}
              onChange={(event) => updateCustomer('phone', event.currentTarget.value)}
              required
              type="tel"
              value={customer.phone}
            />
          </label>
          <label>
            Email (optional)
            <input
              autoComplete="email"
              maxLength={254}
              disabled={isSubmitting}
              onChange={(event) => updateCustomer('email', event.currentTarget.value)}
              type="email"
              value={customer.email}
            />
          </label>
          <label>
            Order notes (optional)
            <textarea
              maxLength={1000}
              disabled={isSubmitting}
              onChange={(event) => updateCustomer('notes', event.currentTarget.value)}
              value={customer.notes}
            />
          </label>
          <fieldset>
            <legend>Pickup time</legend>
            <label className="option-choice">
              <input
                checked={pickupChoice === 'asap'}
                disabled={isSubmitting}
                name="pickup-choice"
                onChange={() => {
                  setPickupChoice('asap');
                  setSubmissionKey('');
                }}
                type="radio"
              />
              As soon as possible
            </label>
            <label className="option-choice">
              <input
                checked={pickupChoice === 'scheduled'}
                disabled={isSubmitting}
                name="pickup-choice"
                onChange={() => {
                  setPickupChoice('scheduled');
                  setSubmissionKey('');
                }}
                type="radio"
              />
              Schedule a pickup
            </label>
            {pickupChoice === 'scheduled' && (
              <label>
                Pickup date and time (Pacific time)
                <input
                  onChange={(event) => {
                    setScheduledLocal(event.currentTarget.value);
                    setSubmissionKey('');
                  }}
                  disabled={isSubmitting}
                  required
                  type="datetime-local"
                  value={scheduledLocal}
                />
              </label>
            )}
          </fieldset>
          {submissionState === 'error' && <p className="checkout-error" role="alert">{errorMessage}</p>}
          <button
            className="primary-action"
            disabled={isSubmitting || cart.length === 0}
            type="submit"
          >
            {submissionState === 'submitting' ? 'Submitting…' : 'Submit pickup order'}
          </button>
          <p className="checkout-disclaimer">
            No payment is collected online. Your order is accepted only after it is saved.
          </p>
        </form>
      </section>
      </dialog>
    </div>
  );
}

function categoryId(category: string) {
  return `menu-category-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}
