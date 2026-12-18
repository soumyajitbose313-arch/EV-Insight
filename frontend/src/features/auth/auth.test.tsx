import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';

import { ACCOUNT, LOCAL_API, renderApp } from '@/test/renderApp';
import { passwordStrength } from '@/features/auth/schemas';
import { THEME_STORAGE_KEY } from '@/lib/theme';
import { server } from '@/test/server';

it('signs in with email and password and follows a protected return path', async () => {
  const user = userEvent.setup();
  let submitted: unknown;
  const router = renderApp('/sign-in?next=/dashboard/profile');
  server.use(
    http.post(`${LOCAL_API}/auth/sign-in`, async ({ request }) => {
      submitted = await request.json();
      expect(request.headers.get('X-EV-Request')).toBe('1');
      return HttpResponse.json({ data: { user: ACCOUNT } });
    }),
  );
  expect(await screen.findByRole('textbox', { name: 'Email address' })).toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument();
  await user.type(screen.getByRole('textbox', { name: 'Email address' }), ACCOUNT.email);
  await user.type(screen.getByLabelText('Password', { selector: 'input' }), 'battery-password');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/profile'));
  expect(await screen.findByText(ACCOUNT.email)).toBeInTheDocument();
  expect(submitted).toEqual({ email: ACCOUNT.email, password: 'battery-password' });
  expect(JSON.stringify(sessionStorage)).not.toContain(ACCOUNT.email);
});

it('shows a sign-in message after signup without opening the dashboard', async () => {
  const user = userEvent.setup();
  server.use(
    http.post(`${LOCAL_API}/auth/sign-up`, async ({ request }) => {
      expect(await request.json()).toMatchObject({
        name: 'Taylor',
        city: 'Pune',
        variant: 'seller',
      });
      return HttpResponse.json({ data: { message: 'Account created. Sign in with your email and password.' } });
    }),
  );
  const router = renderApp('/sign-up?for=seller');
  await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Taylor');
  await user.type(screen.getByRole('textbox', { name: 'City' }), 'Pune');
  await user.type(screen.getByRole('textbox', { name: 'Email address' }), ACCOUNT.email);
  await user.type(
    screen.getByLabelText('Password', { selector: 'input', exact: true }),
    'battery-password',
  );
  await user.type(
    screen.getByLabelText('Confirm password', { selector: 'input' }),
    'battery-password',
  );
  await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: 'Create account' }));
  expect(await screen.findByText('Account created. Sign in with your email and password.')).toBeInTheDocument();
  expect(router.state.location.pathname).toBe('/sign-up');
});

it('shows the safe error and stays signed out for invalid credentials', async () => {
  const user = userEvent.setup();
  const router = renderApp('/sign-in');
  server.use(
    http.post(`${LOCAL_API}/auth/sign-in`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Check your email and password and try again.',
          },
        },
        { status: 401 },
      ),
    ),
  );
  await user.type(await screen.findByRole('textbox', { name: 'Email address' }), ACCOUNT.email);
  await user.type(screen.getByLabelText('Password', { selector: 'input' }), 'wrong-password');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(
    await screen.findByText('Check your email and password and try again.'),
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe('/sign-in');
});

const root = document.documentElement;
const heading = (name: string | RegExp) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 4000 });

afterEach(() => {
  window.localStorage.clear();
  delete root.dataset.theme;
});

describe('signup form', () => {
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
