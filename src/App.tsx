import { useEffect, useRef, useState } from 'react';
import type { MenuEntry } from './integrations/supabase/menu';
import { readActiveMenu } from './integrations/supabase/menu';
import CustomerOrder from './CustomerOrder';
import StaffOrders from './StaffOrders';

const views = ['Home', 'Menu', 'Our Story'] as const;
type View = (typeof views)[number] | 'Staff';

function App() {
  const [activeView, setActiveView] = useState<View>('Home');
  const [menuState, setMenuState] = useState<
    { status: 'loading' | 'empty' | 'error' } |
    { status: 'ready'; items: MenuEntry[] }
  >({ status: 'loading' });
  const [menuRequest, setMenuRequest] = useState(0);
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const previousView = useRef(activeView);

  useEffect(() => {
    if (previousView.current === activeView) return;
    previousView.current = activeView;
    const main = document.getElementById('main-content');
    main?.focus({ preventScroll: true });
    main?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }, [activeView]);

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
            onClick={() => { setActiveView('Home'); setMobileNavigationOpen(false); }}
          >
            <span aria-hidden="true" className="wordmark__mark">雲</span>
            <span>
              <span className="wordmark__name">Yunnan Tasty Garden</span>
              <span className="wordmark__caption">Flavors of Southwest China</span>
            </span>
          </a>
          <button
            aria-controls="main-navigation"
            aria-expanded={mobileNavigationOpen}
            aria-label={mobileNavigationOpen ? 'Close navigation' : 'Open navigation'}
            className="navigation-toggle"
            id="navigation-toggle"
            onClick={() => setMobileNavigationOpen((open) => !open)}
            type="button"
          >
            <span /><span /><span />
          </button>
          <nav
            aria-label="Main navigation"
            className={`main-navigation${mobileNavigationOpen ? ' is-open' : ''}`}
            id="main-navigation"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setMobileNavigationOpen(false);
                document.getElementById('navigation-toggle')?.focus();
              }
            }}
          >
            {views.map((view) => (
              <button
                aria-current={activeView === view ? 'page' : undefined}
                className="navigation-link"
                key={view}
                onClick={() => {
                  setActiveView(view);
                  setMobileNavigationOpen(false);
                }}
                type="button"
              >
                {view}
              </button>
            ))}
            <button className="primary-action navigation-cta" onClick={() => {
              setActiveView('Menu');
              setMobileNavigationOpen(false);
            }} type="button">Order pickup <span aria-hidden="true">↗</span></button>
          </nav>
        </header>

        <main className="main-content" id="main-content" tabIndex={-1}>
          {activeView === 'Home' && (
            <>
              <section aria-labelledby="page-title" className="editorial-hero home-hero">
                <div className="editorial-hero__copy">
                  <p className="hero__overline">A little taste of Yunnan</p>
                  <h1 id="page-title">Come hungry.<br />Leave enchanted.</h1>
                  <p className="hero__summary">
                    Discover the menu, choose what you love, and place a pickup order for the table.
                  </p>
                  <div className="hero-actions">
                    <button className="primary-action" onClick={() => {
                      setActiveView('Menu');
                    }} type="button">Full menu <span aria-hidden="true">↗</span></button>
                    <button className="secondary-action" onClick={() => setActiveView('Our Story')} type="button">
                      Our story
                    </button>
                  </div>
                  <p className="hero-note">Pickup ordering · no online payment</p>
                </div>
                <div aria-label="Illustrative stock food photography; not a verified restaurant dish" className="photo-panel home-hero__photo" role="img" />
              </section>
              <section aria-labelledby="discovery-title" className="discovery-section">
                <div className="discovery-copy">
                  <p className="hero__overline">Around the table</p>
                  <h2 id="discovery-title">Find something to look forward to.</h2>
                  <p>Browse current menu items and their available options. Menu information is supplied by the restaurant.</p>
                  <button className="text-action" onClick={() => {
                    setActiveView('Menu');
                  }} type="button">Explore the full menu <span aria-hidden="true">↗</span></button>
                </div>
                <div aria-hidden="true" className="discovery-art"><span>雲</span></div>
              </section>
              <section aria-labelledby="visit-title" className="visit-section">
                <div aria-label="Illustrative stock dining-room photography; not a verified restaurant location" className="photo-panel visit-photo" role="img" />
                <div className="visit-copy">
                  <p className="hero__overline">Plan a visit</p>
                  <h2 id="visit-title">A place at our table.</h2>
                  <p>Location and business details will be shared here after restaurant verification.</p>
                  <button className="text-action" onClick={() => setActiveView('Our Story')} type="button">Get to know us</button>
                </div>
              </section>
            </>
          )}
          {activeView === 'Our Story' && (
            <section aria-labelledby="page-title" className="story-page">
              <div className="editorial-hero story-hero">
                <div className="editorial-hero__copy">
                  <p className="hero__overline">From Yunnan, with love</p>
                  <h1 id="page-title">One province.<br />A world of flavor.</h1>
                  <p className="hero__summary">A table for sharing, discovery, and the flavors of Yunnan.</p>
                  <a className="primary-action" href="#story-details">Get to know us <span aria-hidden="true">↗</span></a>
                </div>
              </div>
              <section className="story-content" id="story-details">
                <div>
                  <p className="hero__overline">Pull up a chair</p>
                  <h2>Good food is even better together.</h2>
                  <p>Yunnan Tasty Garden brings people together around a menu inspired by Yunnan. Explore the dishes available today and choose what suits your table.</p>
                  <button className="text-action" onClick={() => {
                    setActiveView('Menu');
                  }} type="button">Explore the menu <span aria-hidden="true">↗</span></button>
                </div>
                <div className="story-images">
                  <div aria-label="Illustrative stock noodle photography; not a verified restaurant dish" className="photo-panel story-photo" role="img" />
                  <div aria-label="Illustrative stock dumpling photography; not a verified restaurant dish" className="photo-panel story-photo-detail" role="img" />
                </div>
              </section>
              <section className="story-signoff">
                <p className="hero__overline">Yunnan Tasty Garden</p>
                <h2>Fragrant herbs. Warming spice. A place at our table.</h2>
                <p>We look forward to welcoming you.</p>
              </section>
          </section>
          )}
          <section aria-labelledby="menu-page-title" className="menu-page" hidden={activeView !== 'Menu'}>
              <header className="menu-intro">
                <p className="hero__overline">Made for sharing and savoring</p>
                <h1 id="menu-page-title">The menu</h1>
                <p>Explore current dishes and choose from the options available for each item.</p>
              </header>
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
                  <button className="text-action" onClick={() => {
                    setMenuState({ status: 'loading' }); setMenuRequest((request) => request + 1);
                  }} type="button">Try again</button>
                </div>
              )}
              {menuState.status === 'empty' && (
                <p className="menu-state" role="status">No menu items are available right now.</p>
              )}
              {menuState.status === 'ready' && <CustomerOrder items={activeMenu} />}
          </section>
          {activeView === 'Staff' && (
            <section aria-label="Private staff area" className="staff-page">
              <StaffOrders />
              <button className="text-action" onClick={() => setActiveView('Home')} type="button">Return to customer site</button>
            </section>
          )}
        </main>

        <footer className="site-footer">
          <div>
            <span className="footer-brand">Yunnan Tasty Garden</span>
            <span>Pickup orders · no online payment</span>
            <small>Photography is illustrative stock imagery, not verified restaurant or dish photography.</small>
          </div>
          <button className="staff-entry" onClick={() => setActiveView('Staff')} type="button">Staff</button>
        </footer>
      </div>
    </>
  );
}

export default App;
