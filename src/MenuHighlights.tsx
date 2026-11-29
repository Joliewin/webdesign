import { useState } from 'react';
import type { MenuEntry } from './integrations/supabase/menu';
import { formatPrice } from './menu-price';
import friedRicePhoto from './assets/fried-rice-illustrative.jpg';

const groups = [
  {
    id: 'noodles', label: 'Noodles & soup', mark: '汤',
    categories: ['Rice Noodle/Noodle/Wonton', 'Soup'],
    photos: ['photo-1569718212165-3a8278d5f624', 'photo-1555126634-323283e090fa'],
  },
  {
    id: 'small-plates', label: 'Small plates', mark: '品',
    categories: ['Appetizer'],
    photos: ['photo-1563245372-f21724e3856d', 'photo-1547592180-85f173990554'],
  },
  {
    id: 'wok', label: 'From the wok', mark: '炒',
    categories: ['Fried Rice/Noodle/Rice Noodle'],
    photos: ['photo-1512058564366-18510be2db19', 'photo-1515003197210-e0cd7184f8b5'],
  },
] as const;

type GroupId = (typeof groups)[number]['id'];

interface MenuHighlightsProps {
  items: MenuEntry[];
  onViewMenu: () => void;
  status: 'loading' | 'empty' | 'error' | 'ready';
}

export default function MenuHighlights({ items, onViewMenu, status }: MenuHighlightsProps) {
  const [filter, setFilter] = useState<GroupId | 'all'>('all');
  const dishes = groups.flatMap((group) => group.categories
    .flatMap((category) => items
      .filter((item) =>
        item.is_active &&
        !item.name.startsWith('[TEST ONLY]') &&
        (item.category_name === category || item.category_name.startsWith(`${category} / `)),
      )
      .slice(0, group.categories.length === 1 ? 2 : 1))
    .map((item, index) => ({ item, group, photo: group.photos[index], index })))
    .sort((a, b) => a.index - b.index);
  const visibleDishes = dishes.filter(({ group }) => filter === 'all' || group.id === filter);

  return (
    <section aria-labelledby="favorites-title" className="favorites-section" id="favorites" tabIndex={-1}>
      <div className="favorites-toolbar">
        <div className="favorites-heading">
          <h2 id="favorites-title">Your Favorites</h2>
          <div className="favorites-heading__actions">
            <button aria-disabled="true" className="primary-action ai-action" type="button">
              AI Decides <span aria-hidden="true">✦</span>
            </button>
            <button className="secondary-action favorites-menu-action" onClick={onViewMenu} type="button">
              View Full Menu <span aria-hidden="true" className="favorites-menu-action__arrow">↗</span>
            </button>
          </div>
        </div>
        <div aria-label="Filter menu highlights" className="favorites-filters" role="group">
          <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')} type="button">
            All highlights
          </button>
          {groups.map(({ id, label }) => (
            <button aria-pressed={filter === id} key={id} onClick={() => setFilter(id)} type="button">
              {label}
            </button>
          ))}
        </div>
      </div>
      {status === 'loading' && <p role="status">Loading menu highlights…</p>}
      {status === 'error' && <p role="status">Menu highlights are temporarily unavailable.</p>}
      {(status === 'empty' || status === 'ready') && (
        <p className={visibleDishes.length ? 'visually-hidden' : undefined} role="status">
          {visibleDishes.length
            ? `${visibleDishes.length} menu highlights shown.`
            : 'No menu highlights in this selection right now.'}
        </p>
      )}
      {visibleDishes.length > 0 && (
        <ul aria-label="Menu highlights" className="favorites-grid">
          {visibleDishes.map(({ item, group, photo }) => (
            <li className="favorite-dish" key={item.id}>
              <span aria-hidden="true" className={`favorite-dish__art favorite-dish__art--${group.id}`}>
                {group.mark}
                <img
                  alt=""
                  key={photo}
                  loading="lazy"
                  onError={(event) => { event.currentTarget.hidden = true; }}
                  src={item.name.toLowerCase().includes('beef fried rice')
                    ? friedRicePhoto
                    : `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=900&q=82`}
                />
              </span>
              <div className="favorite-dish__content">
                <div className="favorite-dish__heading">
                  <h3>{item.name}</h3>
                  <span>{formatPrice(item.price_cents)}</span>
                </div>
                {item.description && <p>{item.description}</p>}
                <span className="favorite-dish__category">{group.label}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="favorites-note">
        Explore a selection from the live menu. Restaurant-confirmed favorites have not been listed yet.
        Photos are illustrative and may not show the listed dish.
      </p>
    </section>
  );
}
