import { useState } from 'react';

const views = ['Home', 'Menu', 'Our Story'] as const;
type View = (typeof views)[number];

function App() {
  const [activeView, setActiveView] = useState<View>('Home');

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
                onClick={() => setActiveView(view)}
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
                  onClick={() => setActiveView('Menu')}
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
              <p className="hero__overline">Yunnan Tasty Garden</p>
              <h1 id="page-title">
                {activeView === 'Menu' ? 'The menu is on its way.' : 'Our story'}
              </h1>
              <p className="hero__summary">
                {activeView === 'Menu'
                  ? 'Menu information will appear here when it is available. Preview samples are not verified menu items.'
                  : 'We’re preparing this space for the story of Yunnan Tasty Garden.'}
              </p>
              <button
                className="text-action"
                onClick={() => setActiveView('Home')}
                type="button"
              >
                Back home
              </button>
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

export default App;
