import { useEffect, useState } from 'react';
import type { MenuEntry } from './integrations/supabase/menu';
import { readActiveMenu } from './integrations/supabase/menu';

const views = ['Home', 'Menu', 'Our Story'] as const;
type View = (typeof views)[number];

function App() {
  const [activeView, setActiveView] = useState<View>('Home');
  const [menuState, setMenuState] = useState<
    { status: 'loading' | 'empty' | 'error' } |
    { status: 'ready'; items: MenuEntry[] }
  >({ status: 'loading' });
  const [menuRequest, setMenuRequest] = useState(0);

  useEffect(() => {
    if (activeView !== 'Menu') return;

    const controller = new AbortController();
    void readActiveMenu(
      {
        url: import.meta.env.VITE_SUPABASE_URL ?? '',
        anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
      },
      controller.signal,
    ).then(
      (items) => {
        if (!controller.signal.aborted) {
          setMenuState(items.length ? { status: 'ready', items } : { status: 'empty' });
        }
      },
      () => {
        if (!controller.signal.aborted) setMenuState({ status: 'error' });
      },
    );

    return () => controller.abort();
  }, [activeView, menuRequest]);

  const activeMenu = menuState.status === 'ready' ? menuState.items : [];
  const categories = [...new Set(activeMenu.map((item) => item.category_name))];
  const isSyntheticMenu = activeMenu.some(
    (item) => item.name.startsWith('[TEST ONLY]') ||
      item.category_name.startsWith('[SYNTHETIC TEST DATA'),
  );

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="site-shell">
        <header className="site-header">
          <a
            aria-label="Yunnan Tasty Garden home"
            className="wordmark"
            href="#home"
            onClick={() => setActiveView('Home')}
          >
            <span className="wordmark__name">Yunnan Tasty Garden</span>
          </a>
          <nav aria-label="Main navigation" className="main-navigation">
            {views.map((view) => (
              <button
                aria-current={activeView === view ? 'page' : undefined}
                className="navigation-link"
                key={view}
                onClick={() => {
                  if (view === 'Menu') setMenuState({ status: 'loading' });
                  setActiveView(view);
                }}
                type="button"
              >
                {view}
              </button>
            ))}
          </nav>
        </header>

        <main className="main-content" id="main-content">
          <div className="eyebrow">
            <span aria-hidden="true" className="eyebrow__rule" />
            {activeView === 'Home' ? 'Pickup ordering' : activeView}
          </div>
          {activeView === 'Home' ? (
            <section aria-labelledby="page-title" className="hero">
              <div className="hero__copy">
                <p className="hero__overline">Yunnan Tasty Garden</p>
                <h1 id="page-title">A place at our table, coming soon.</h1>
                <p className="hero__summary">
                  We’re preparing a thoughtful way to browse the menu and order
                  for pickup.
                </p>
                <button
                  className="primary-action"
                  onClick={() => {
                    setMenuState({ status: 'loading' });
                    setActiveView('Menu');
                  }}
                  type="button"
                >
                  Explore the menu
                  <span aria-hidden="true">↗</span>
                </button>
              </div>
              <div aria-hidden="true" className="hero-art">
                <span className="hero-art__sun" />
                <span className="hero-art__line hero-art__line--one" />
                <span className="hero-art__line hero-art__line--two" />
                <span className="hero-art__caption">Yunnan Tasty Garden</span>
              </div>
            </section>
          ) : (
            <section aria-labelledby="page-title" className="content-panel">
              {activeView === 'Menu' ? (
                <>
                  <p className="hero__overline">Yunnan Tasty Garden</p>
                  <h1 id="page-title">The menu</h1>
                  {isSyntheticMenu && (
                    <p className="menu-notice" role="status">
                      Development data only — these sample dishes and prices are not verified.
                    </p>
                  )}
                  {menuState.status === 'loading' && (
                    <p aria-live="polite" className="menu-state" role="status">Loading menu…</p>
                  )}
                  {menuState.status === 'error' && (
                    <div className="menu-state" role="alert">
                      <p>The menu is temporarily unavailable. Please try again later.</p>
                      <button
                        className="text-action"
                        onClick={() => {
                          setMenuState({ status: 'loading' });
                          setMenuRequest((request) => request + 1);
                        }}
                        type="button"
                      >
                        Try again
                      </button>
                    </div>
                  )}
                  {menuState.status === 'empty' && (
                    <p className="menu-state" role="status">
                      No menu items are available right now.
                    </p>
                  )}
                  {menuState.status === 'ready' && (
                    <div className="menu-content">
                      <nav aria-label="Menu categories" className="menu-categories">
                        {categories.map((category) => (
                          <a href={`#${categoryId(category)}`} key={category}>{category}</a>
                        ))}
                      </nav>
                      {categories.map((category) => (
                        <section
                          aria-labelledby={`${categoryId(category)}-heading`}
                          className="menu-category"
                          id={categoryId(category)}
                          key={category}
                        >
                          <h2 id={`${categoryId(category)}-heading`}>{category}</h2>
                          <ul className="menu-list">
                            {activeMenu.filter((item) => item.category_name === category).map((item) => (
                              <li className="menu-item" key={item.id}>
                                <div className="menu-item__heading">
                                  <h3>{item.name}</h3>
                                  <span>{formatPrice(item.price_cents)}</span>
                                </div>
                                {item.description && <p>{item.description}</p>}
                                {(item.options.some(({ option_kind }) => option_kind === 'spice') ||
                                  item.options.some(({ option_kind }) => option_kind === 'add_on')) && (
                                  <dl className="menu-options">
                                    {(['spice', 'add_on'] as const).map((kind) => {
                                      const choices = item.options.filter((option) => option.option_kind === kind);
                                      return choices.length ? (
                                        <div key={kind}>
                                          <dt>{kind === 'spice' ? 'Spice choices' : 'Add-ons'}</dt>
                                          <dd>{choices.map((option) => (
                                            <span key={option.id}>
                                              {option.label}
                                              {option.price_delta_cents > 0 &&
                                                ` (+${formatPrice(option.price_delta_cents)})`}
                                            </span>
                                          ))}</dd>
                                        </div>
                                      ) : null;
                                    })}
                                  </dl>
                                )}
                              </li>
                            ))}
                          </ul>
                        </section>
                      ))}
                    </div>
                  )}
                  <button className="text-action" onClick={() => setActiveView('Home')} type="button">
                    Back home
                  </button>
                </>
              ) : (
                <>
                  <p className="hero__overline">Yunnan Tasty Garden</p>
                  <h1 id="page-title">Our story</h1>
                  <p className="hero__summary">
                    We’re preparing this space for the story of Yunnan Tasty Garden.
                  </p>
                  <button className="text-action" onClick={() => setActiveView('Home')} type="button">
                    Back home
                  </button>
                </>
              )}
            </section>
          )}
        </main>

        <footer className="site-footer">
          <span>Yunnan Tasty Garden</span>
          <span>Pickup ordering is being prepared</span>
        </footer>
      </div>
    </>
  );
}

function categoryId(category: string) {
  return `menu-category-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function formatPrice(cents: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}

export default App;
