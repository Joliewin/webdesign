import { useEffect, useState } from 'react';
import type { MenuEntry } from './integrations/supabase/menu';
import { readActiveMenu } from './integrations/supabase/menu';
import CustomerOrder from './CustomerOrder';
import StaffOrders from './StaffOrders';

const views = ['Home', 'Menu', 'Our Story', 'Staff'] as const;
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
                <h1 id="page-title">A place at our table.</h1>
                <p className="hero__summary">
                  Browse the menu and build a pickup order from the dishes available today.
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
            <section
              aria-labelledby={activeView === 'Staff' ? 'staff-title' : 'page-title'}
              className="content-panel"
            >
              {activeView === 'Staff' ? (
                <>
                  <StaffOrders />
                  <button className="text-action" onClick={() => setActiveView('Home')} type="button">
                    Back home
                  </button>
                </>
              ) : (
                <>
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
                        <p aria-live="polite" className="menu-state" role="status">
                          Loading menu…
                        </p>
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
                      {menuState.status === 'ready' && <CustomerOrder items={activeMenu} />}
                      <button
                        className="text-action"
                        onClick={() => setActiveView('Home')}
                        type="button"
                      >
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
                      <button
                        className="text-action"
                        onClick={() => setActiveView('Home')}
                        type="button"
                      >
                        Back home
                      </button>
                    </>
                  )}
                </>
              )}
            </section>
          )}
        </main>

        <footer className="site-footer">
          <span>Yunnan Tasty Garden</span>
          <span>Pickup orders · no online payment</span>
        </footer>
      </div>
    </>
  );
}

export default App;
