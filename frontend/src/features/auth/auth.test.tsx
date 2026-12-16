import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createAuthAdapter,
  NOT_CONNECTED_MESSAGE,
  NotConnectedAdapter,
} from '@/features/auth/authAdapter';
import { passwordStrength } from '@/features/auth/schemas';
import { THEME_STORAGE_KEY } from '@/lib/theme';
import { mockHealth, renderApp } from '@/test/renderApp';

const root = document.documentElement;
const SECRET = 'Sup3r-secret-pass!';

/** Watches every place a browser could keep or send something. */
function watchStorage() {
  const setItem = vi.spyOn(Storage.prototype, 'setItem');
  const cookie = vi.spyOn(document, 'cookie', 'set');
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  const log = vi.spyOn(console, 'log');
  const info = vi.spyOn(console, 'info');
  return { setItem, cookie, fetchSpy, log, info };
}

const heading = (name: string | RegExp) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 4000 });

beforeEach(() => mockHealth());

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  delete root.dataset.theme;
});

describe('NotConnectedAdapter', () => {
  it('is the default, and creates, stores and sends nothing', async () => {
    const watch = watchStorage();
    const adapter = createAuthAdapter();
    expect(adapter).toBeInstanceOf(NotConnectedAdapter);
    const listener = vi.fn();
    const stop = adapter.onChange(listener);

    const input = { variant: 'buyer' as const, email: 'a@example.com', password: SECRET };
    expect(await adapter.signIn(input)).toEqual({ status: 'not-connected' });
    expect(await adapter.signUp({ ...input, name: 'A' })).toEqual({ status: 'not-connected' });
    await adapter.signOut();
    expect(await adapter.getSession()).toBeNull();
    stop();

    expect(listener).not.toHaveBeenCalled();
    expect(watch.setItem).not.toHaveBeenCalled();
    expect(watch.cookie).not.toHaveBeenCalled();
    expect(watch.fetchSpy).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });
});

describe('sign up page', () => {
  it('switches variants with their own fields, and tabs with the keyboard', async () => {
    const user = userEvent.setup();
    const router = renderApp('/sign-up');
    await heading('Check the battery before you buy.');

    expect(screen.getByRole('tab', { name: 'Buyer' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByLabelText('City')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Seller' }));
    expect(await heading('Give buyers a clear battery summary.')).toBeInTheDocument();
    expect(screen.getByLabelText('City')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?for=seller');

    // Two tabs: the arrows wrap around in both directions.
    expect(screen.getAllByRole('tab')).toHaveLength(2);
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Buyer' })).toHaveFocus();
    expect(router.state.location.search).toBe('?for=buyer');
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Seller' })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Buyer' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Seller' })).toHaveFocus();
  });

  it.each(['/sign-in', '/sign-up'])('%s?for=dealer falls back to Buyer', async (path) => {
    renderApp(`${path}?for=dealer`);
    await heading(/Check the battery before you buy/);

    expect(screen.getByRole('tab', { name: 'Buyer' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('tab')).toHaveLength(2);
    expect(screen.queryByLabelText('Business name')).not.toBeInTheDocument();
  });

  it('falls back to Buyer for an unknown variant', async () => {
    renderApp('/sign-in?for=admin');
    await heading(/Check the battery/);
    expect(screen.getByRole('tab', { name: 'Buyer' })).toHaveAttribute('aria-selected', 'true');
  });

  it('lists problems in a summary that links to each field', async () => {
    const user = userEvent.setup();
    renderApp('/sign-up');
    await heading('Check the battery before you buy.');

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    const summary = await screen.findByRole('alert');
    expect(summary).toHaveFocus();
    expect(summary).toHaveTextContent('Name: Enter your name.');
    expect(summary).toHaveTextContent('Confirmation: Tick the box');
    await user.click(within(summary).getByRole('link', { name: /^Email address/ }));
    expect(screen.getByLabelText('Email address')).toHaveFocus();
    expect(screen.getByLabelText('Email address')).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows and hides the password, and describes its strength in words', async () => {
    const user = userEvent.setup();
    renderApp('/sign-up');
    await heading('Check the battery before you buy.');
    const field = screen.getByLabelText('Password');

    await user.type(field, 'short');
    expect(screen.getByText(/Password strength: Too short\./)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(field).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('clears the password, saves nothing personal and continues to the dashboard', async () => {
    const user = userEvent.setup();
    const router = renderApp('/sign-up?for=seller');
    await heading('Give buyers a clear battery summary.');
    const watch = watchStorage();

    await user.type(screen.getByLabelText('Name'), 'Sam');
    await user.type(screen.getByLabelText('City'), 'Pune');
    await user.type(screen.getByLabelText('Email address'), 'sam@example.com');
    await user.type(screen.getByLabelText('Password'), SECRET);
    await user.type(screen.getByLabelText('Confirm password'), SECRET);
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'));
    expect(await screen.findByRole('status', {}, { timeout: 4000 })).toHaveTextContent(
      NOT_CONNECTED_MESSAGE,
    );

    // The only write is the preview flag and the audience.
    expect(watch.setItem.mock.calls).toEqual([
      ['ev-insight.preview-session', '{"active":true,"audience":"seller"}'],
    ]);
    expect(watch.cookie).not.toHaveBeenCalled();
    expect(watch.fetchSpy).not.toHaveBeenCalled();
    expect(watch.log).not.toHaveBeenCalled();
    expect(watch.info).not.toHaveBeenCalled();
    expect(document.body).not.toHaveTextContent(SECRET);
    expect(document.body).not.toHaveTextContent('sam@example.com');
    expect(router.state.location.state).toBeNull();
  });
});

describe('themes on sign in and sign up', () => {
  it('shows a saved carbon theme as dark, offering light and dark only', async () => {
    window.localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ mode: 'carbon', accent: 'red' }),
    );
    renderApp('/sign-in');
    await heading(/Check the battery/);

    expect(root.dataset.theme).toBe('dark');
    expect(root.dataset.accent).toBe('red');
    const modes = screen.getByRole('radiogroup', { name: 'Theme mode' });
    expect(
      within(modes)
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('value')),
    ).toEqual(['light', 'dark']);
    expect(within(modes).getByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(screen.getAllByRole('radio', { name: /^Accent:/ })).toHaveLength(6);
  });

  it('returns to carbon on leaving for the dashboard', async () => {
    window.localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ mode: 'carbon', accent: 'blue' }),
    );
    const router = renderApp('/sign-in', { signedIn: true });
    await heading(/Check the battery/);
    expect(root.dataset.theme).toBe('dark');

    await router.navigate('/dashboard');
    await heading('Choose how to start.');
    expect(root.dataset.theme).toBe('carbon');
  });
});

describe('passwordStrength', () => {
  it.each([
    ['abc', 'Too short'],
    ['abcdefgh', 'Weak'],
    ['abcdefG1', 'Fair'],
    ['abcdefG1!xyz', 'Strong'],
  ])('rates %s as %s', (password, label) => {
    expect(passwordStrength(password).label).toBe(label);
  });
});
