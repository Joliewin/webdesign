import { useEffect, useRef, useState } from 'react';
import type { MenuEntry } from './integrations/supabase/menu';
import { readActiveMenu } from './integrations/supabase/menu';
import CustomerOrder from './CustomerOrder';
import MenuHighlights from './MenuHighlights';
import StaffOrders from './StaffOrders';

const views = ['Home', 'Menu', 'Our Story'] as const;
type View = (typeof views)[number] | 'Staff';

function focusSection(id: string) {
  const section = document.getElementById(id);
  section?.focus({ preventScroll: true });
  section?.scrollIntoView?.({ block: 'start' });
}

function App() {
  const [activeView, setActiveView] = useState<View>('Home');
  const [menuState, setMenuState] = useState<
    { status: 'loading' | 'empty' | 'error' } |
    { status: 'ready'; items: MenuEntry[] }
  >({ status: 'loading' });
  const [menuRequest, setMenuRequest] = useState(0);
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [orderRequest, setOrderRequest] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [footerVisible, setFooterVisible] = useState(0);
  const navigationToggle = useRef<HTMLButtonElement>(null);
  const locationNavigationRequested = useRef(false);
  const previousView = useRef(activeView);
  const menuReadComplete = useRef(false);

  useEffect(() => {
    const updateHeader = () => setHeaderScrolled(window.scrollY > 20);
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
    return () => window.removeEventListener('scroll', updateHeader);
  }, []);

  useEffect(() => {
    const updateFooter = () => {
      const footer = document.querySelector('.site-footer');
      setFooterVisible(footer ? Math.max(0, window.innerHeight - footer.getBoundingClientRect().top) : 0);
    };
    updateFooter();
    window.addEventListener('scroll', updateFooter, { passive: true });
    window.addEventListener('resize', updateFooter);
    return () => {
      window.removeEventListener('scroll', updateFooter);
      window.removeEventListener('resize', updateFooter);
    };
  }, [activeView, menuState]);

  useEffect(() => {
    if (activeView === 'Home' && locationNavigationRequested.current) {
      locationNavigationRequested.current = false;
      previousView.current = activeView;
      focusSection('locations');
      return;
    }
    if (previousView.current === activeView) return;
    previousView.current = activeView;
    const main = document.getElementById('main-content');
    main?.focus({ preventScroll: true });
    main?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }, [activeView, mobileNavigationOpen]);

  useEffect(() => {
    if (activeView !== 'Menu' && (activeView !== 'Home' || menuReadComplete.current)) return;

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
          menuReadComplete.current = true;
          setMenuState(items.length ? { status: 'ready', items } : { status: 'empty' });
        }
      },
      () => {
        if (!controller.signal.aborted) {
          menuReadComplete.current = true;
          setMenuState({ status: 'error' });
        }
      },
    );

    return () => controller.abort();
  }, [activeView, menuRequest]);

  const activeMenu = menuState.status === 'ready' ? menuState.items : [];
  const openOrder = () => {
    setMobileNavigationOpen(false);
    setActiveView('Menu');
    setOrderRequest((current) => current + 1);
  };
  const navigateToLocation = () => {
    setMobileNavigationOpen(false);
    if (activeView === 'Home' && !mobileNavigationOpen) {
      focusSection('locations');
      return;
    }
    locationNavigationRequested.current = true;
    setActiveView('Home');
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="site-shell">
        <header
          className={`site-header${activeView === 'Staff' ? ' site-header--light-page' : ''}${headerScrolled || mobileNavigationOpen ? ' is-solid' : ''}`}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setMobileNavigationOpen(false);
          }}
          onKeyDown={(event) => {
            if (mobileNavigationOpen && event.key === 'Escape') {
              setMobileNavigationOpen(false);
              navigationToggle.current?.focus();
            }
          }}
        >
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
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              setMobileNavigationOpen((open) => !open);
            }}
            ref={navigationToggle}
            type="button"
          >
            <span /><span /><span />
          </button>
          <nav
            aria-label="Main navigation"
            className={`main-navigation${mobileNavigationOpen ? ' is-open' : ''}`}
            id="main-navigation"
          >
            {views.map((view) => (
              <button
                aria-current={activeView === view ? 'page' : undefined}
                className="navigation-link"
                key={view}
                onClick={() => {
                  if (mobileNavigationOpen && view === activeView) navigationToggle.current?.focus();
                  setActiveView(view);
                  setMobileNavigationOpen(false);
                }}
                type="button"
              >
                {view}
              </button>
            ))}
            <button
              className="navigation-link"
              onClick={navigateToLocation}
              type="button"
            >
              Visit Us
            </button>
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
                    }} type="button">Full Menu <span aria-hidden="true">↗</span></button>
                    <button className="secondary-action" onClick={() => focusSection('favorites')} type="button">
                      Your Favorites
                    </button>
                    <button className="secondary-action" onClick={navigateToLocation} type="button">
                      Find Our Location
                    </button>
                    <button aria-label={`Order Now, ${cartCount} items in your order`} className="primary-action order-now-action" onClick={openOrder} type="button">
                      Order Now <span aria-hidden="true" className="order-count">{cartCount}</span>
                    </button>
                  </div>
                  <p className="hero-note">Pickup ordering · no online payment</p>
                </div>
                <div aria-label="Illustrative stock food photography; not a verified restaurant dish" className="photo-panel home-hero__photo" role="img" />
              </section>
              <MenuHighlights items={activeMenu} onViewMenu={() => setActiveView('Menu')} status={menuState.status} />
              <section aria-labelledby="visit-title" className="visit-section" id="locations" tabIndex={-1}>
                <div className="photo-panel visit-photo">
                  <h2 id="visit-title">Visit Us</h2>
                </div>
                <div className="visit-copy">
                  <h3 className="hero__overline">Location</h3>
                  <address>5115 Spring Mountain Road, Ste 103–105<br />Las Vegas, NV 89146</address>
                  <h3 className="hero__overline">Opening hours</h3>
                  <p>Daily · 11:00 a.m.–9:30 p.m. local time<br />
                    <a href="tel:+17028264888">(702) 826-4888</a>
                  </p>
                  <a
                    aria-label="Get directions (opens in a new tab)"
                    className="primary-action"
                    href="https://www.google.com/maps/dir/?api=1&destination=5115+Spring+Mountain+Road+Ste+103-105%2C+Las+Vegas%2C+NV+89146"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Get directions <span aria-hidden="true">↗</span>
                  </a>
                  <small>Details sourced from third-party listings.</small>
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
                <h1 id="menu-page-title" tabIndex={-1}>The menu</h1>
                <p>Explore current dishes and choose from the options available for each item.</p>
              </header>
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
               {menuState.status === 'ready' && (
                 <CustomerOrder isVisible={activeView === 'Menu'} items={activeMenu} onCartCountChange={setCartCount} orderRequest={orderRequest} />
               )}
          </section>
          {activeView === 'Staff' && (
            <section aria-label="Private staff area" className="staff-page">
              <StaffOrders />
              <button className="text-action" onClick={() => setActiveView('Home')} type="button">Return to customer site</button>
            </section>
          )}
        </main>

        {activeView !== 'Staff' && (
          <div className="floating-customer-actions" role="group" aria-label="Customer actions"
            style={{ bottom: `calc(var(--floating-gap) + ${footerVisible}px)` }}>
            <button aria-disabled="true" className="primary-action ai-action" type="button">
              AI Decide <span aria-hidden="true">✦</span>
            </button>
            <button aria-label={`Order Now, ${cartCount} items in your order`} className="primary-action order-now-action" id="floating-order-action" onClick={openOrder} type="button">
              Order Now {cartCount === 0 && <span aria-hidden="true">↗</span>}<span aria-hidden="true" className="order-count">{cartCount}</span>
            </button>
          </div>
        )}

        <footer className="site-footer">
          <div className="footer-main">
            <div className="footer-brand">
              <a href="#home" onClick={() => { setActiveView('Home'); setMobileNavigationOpen(false); }}>Yunnan Tasty Garden</a>
              <span className="footer-copyright">© {new Date().getFullYear()} Yunnan Tasty Garden</span>
            </div>
            <nav aria-label="Footer navigation" className="footer-links">
              <button onClick={() => setActiveView('Our Story')} type="button">Our Story</button>
              <button onClick={() => setActiveView('Menu')} type="button">The Menu</button>
              <button onClick={navigateToLocation} type="button">Visit Us</button>
              <button className="staff-entry" onClick={() => setActiveView('Staff')} type="button">Staff</button>
            </nav>
          </div>
          <small>Photography is illustrative stock imagery, not verified restaurant or dish photography.</small>
        </footer>
      </div>
    </>
  );
}

export default App;
