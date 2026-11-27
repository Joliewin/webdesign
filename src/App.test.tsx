import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('application shell', () => {
  it('renders a usable home view and accessible primary navigation', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'A place at our table, coming soon.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: 'Main navigation' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Skip to content' }),
    ).toHaveAttribute('href', '#main-content');
  });

  it('changes the primary view through keyboard-operable navigation', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^Menu$/ }));

    expect(
      screen.getByRole('heading', { name: 'The menu is on its way.' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Preview samples are not verified menu items/))
      .toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('connects the primary call to action to menu navigation', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Explore the menu' }));

    expect(
      screen.getByRole('heading', { name: 'The menu is on its way.' }),
    ).toBeInTheDocument();
  });

  it('returns home from the secondary view', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Our Story' }));
    await user.click(screen.getByRole('button', { name: 'Back home' }));

    expect(
      screen.getByRole('heading', { name: 'A place at our table, coming soon.' }),
    ).toBeInTheDocument();
  });

  it('returns to the home view using the wordmark', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^Menu$/ }));
    await user.click(
      screen.getByRole('link', { name: 'Yunnan Tasty Garden home' }),
    );

    expect(
      screen.getByRole('heading', { name: 'A place at our table, coming soon.' }),
    ).toBeInTheDocument();
  });
});
