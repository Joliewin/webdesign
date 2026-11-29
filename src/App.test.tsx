import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const { readMenu } = vi.hoisted(() => ({ readMenu: vi.fn() }));
vi.mock('./integrations/supabase/menu', () => ({ readActiveMenu: readMenu }));

beforeEach(() => {
  readMenu.mockResolvedValue([]);
});

describe('application shell', () => {
  it('keeps staff access out of the public navigation and labels stock imagery honestly', () => {
    render(<App />);
    const navigation = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(navigation.textContent).not.toMatch(/Staff/);
    expect(screen.getByRole('button', { name: 'Staff' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'AI Decide' }))
      .toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(/Photography is illustrative stock imagery/)).toBeInTheDocument();
    expect(screen.getByText(/from third-party listings/)).toBeInTheDocument();
  });

  it('opens and closes mobile navigation with selection and Escape', async () => {
    const user = userEvent.setup();
    render(<App />);
    const toggle = screen.getByRole('button', { name: 'Open navigation' });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: 'Our Story' }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('main')).toHaveFocus();
    await user.click(toggle);
    screen.getByRole('button', { name: 'Home' }).focus();
    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
    expect(screen.getByRole('heading', { name: /One province/ })).toBeInTheDocument();

    await user.keyboard('{Enter}');
    await user.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: 'Our Story' }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('renders a usable home view and accessible primary navigation', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Come hungry.Leave enchanted.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: 'Main navigation' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Skip to content' }),
    ).toHaveAttribute('href', '#main-content');
  });

  it('shows the empty menu state through keyboard-operable navigation', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^Menu$/ }));

    expect(await screen.findByRole('heading', { name: 'The menu' }))
      .toBeInTheDocument();
    expect(await screen.findByText('No menu items are available right now.'))
      .toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('connects the primary call to action to menu navigation', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^Full Menu/ }));

    expect(await screen.findByRole('heading', { name: 'The menu' }))
      .toBeInTheDocument();
  });

  it('offers preview-aligned home actions without inventing favorites or location details', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Your Favorites' })).toBeInTheDocument();
    expect(screen.getByText(/Restaurant-confirmed favorites have not been listed yet/))
      .toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Visit Us' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '(702) 826-4888' }))
      .toHaveAttribute('href', 'tel:+17028264888');
    const directions = screen.getByRole('link', { name: 'Get directions (opens in a new tab)' });
    expect(directions).toHaveAttribute('target', '_blank');
    expect(directions).toHaveAttribute('rel', 'noopener noreferrer');

    await user.click(screen.getByRole('button', { name: 'Find Our Location' }));

    expect(screen.getByRole('region', { name: 'Visit Us' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'AI Decides' }))
      .toHaveAttribute('aria-disabled', 'true');
  });

  it('offers a floating order action on the customer home and routes it to the live menu', async () => {
    const user = userEvent.setup();
    render(<App />);

    const actions = within(screen.getByRole('group', { name: 'Customer actions' }));
    await user.click(actions.getByRole('button', { name: /^Order Now/ }));

    expect(await screen.findByRole('heading', { name: 'The menu' })).toBeInTheDocument();
    expect(actions.getByRole('button', { name: /^Order Now/ })).toBeInTheDocument();
  });

  it('returns home from the secondary view', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: 'Our Story' }));
    await user.click(screen.getByRole('button', { name: 'Home' }));

    expect(
      screen.getByRole('heading', { name: 'Come hungry.Leave enchanted.' }),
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
      screen.getByRole('heading', { name: 'Come hungry.Leave enchanted.' }),
    ).toBeInTheDocument();
  });
});
