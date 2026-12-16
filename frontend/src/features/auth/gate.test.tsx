import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { PERSIST_PREVIEW_SESSION } from '@/features/auth/config';
import { PREVIEW_SESSION_KEY, safeNext } from '@/features/auth/previewSession';
import { renderApp } from '@/test/renderApp';

const heading = (name: string | RegExp) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 4000 });
const stored = () => window.sessionStorage.getItem(PREVIEW_SESSION_KEY);
const at = (router: ReturnType<typeof renderApp>) =>
  `${router.state.location.pathname}${router.state.location.search}`;

type User = ReturnType<typeof userEvent.setup>;

async function signIn(user: User) {
  await user.type(await screen.findByLabelText('Name', {}, { timeout: 4000 }), 'Sam');
  await user.type(screen.getByLabelText('Email address'), 'sam@example.com');
  await user.type(screen.getByLabelText('Password'), 'Sup3r-secret-pass!');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('signed out', () => {
  it.each([
    '/dashboard',
    '/dashboard/results',
    '/dashboard/results?tab=advanced',
    '/dashboard/guide',
    '/dashboard/profile',
    '/dashboard/no-such-page',
    '/quick-assessment',
    '/quick-assessment/results',
    '/advanced-analysis',
    '/advanced-analysis/results',
  ])('%s redirects to sign in with the destination kept', async (path) => {
    const router = renderApp(path, { signedIn: false });

    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'));
    expect(new URLSearchParams(router.state.location.search).get('next')).toBe(path);
  });

  it('keeps the audience from the address', async () => {
    const router = renderApp('/advanced-analysis?for=seller', { signedIn: false });

    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'));
    const query = new URLSearchParams(router.state.location.search);
    expect(query.get('next')).toBe('/advanced-analysis?for=seller');
    expect(query.get('for')).toBe('seller');
  });

  it.each(['/', '/no-such-page'])('%s stays public', (path) => {
    const router = renderApp(path, { signedIn: false });
    expect(router.state.location.pathname).toBe(path);
  });

  it.each([
    ['Start Quick Assessment', '/quick-assessment'],
    ['Advanced analysis Experimental', '/advanced-analysis'],
  ])('the hero button "%s" goes through sign in', async (name, destination) => {
    const user = userEvent.setup();
    const router = renderApp('/');
    const hero = within(screen.getByRole('region', { name: /Know your EV battery/ }));

    await user.click(hero.getByRole('link', { name }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'));
    expect(new URLSearchParams(router.state.location.search).get('next')).toBe(destination);
  });

  it('the call-to-action band goes through sign in', async () => {
    const user = userEvent.setup();
    const router = renderApp('/');
    const band = within(screen.getByRole('region', { name: 'Ready to check a battery?' }));

    await user.click(band.getByRole('link', { name: 'Start Quick Assessment' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'));
    expect(router.state.location.search).toBe('?next=%2Fquick-assessment');
  });
});

describe('signing in', () => {
  it('continues to the destination and keeps the message', async () => {
    const user = userEvent.setup();
    const router = renderApp('/quick-assessment', { signedIn: false });

    await signIn(user);

    await heading('Quick Assessment');
    expect(at(router)).toBe('/quick-assessment');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Accounts are not connected yet. Nothing was saved.',
    );
  });

  it('keeps the destination across the audience tabs and the switch to sign up', async () => {
    const user = userEvent.setup();
    const router = renderApp('/advanced-analysis', { signedIn: false });
    await heading(/Check the battery/);

    await user.click(screen.getByRole('tab', { name: 'Seller' }));
    expect(new URLSearchParams(router.state.location.search).get('next')).toBe(
      '/advanced-analysis',
    );
    expect(await screen.findByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/sign-up?for=seller&next=%2Fadvanced-analysis',
    );
  });

  it('a sign-up also starts the preview session and continues', async () => {
    const user = userEvent.setup();
    const router = renderApp('/sign-up?for=buyer&next=%2Fdashboard%2Fguide');
    await heading('Check the battery before you buy.');

    await user.type(screen.getByLabelText('Name'), 'Sam');
    await user.type(screen.getByLabelText('Email address'), 'sam@example.com');
    await user.type(screen.getByLabelText('Password'), 'Sup3r-secret-pass!');
    await user.type(screen.getByLabelText('Confirm password'), 'Sup3r-secret-pass!');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await heading('Guide');
    expect(at(router)).toBe('/dashboard/guide');
    expect(stored()).toBe('{"active":true,"audience":"buyer"}');
  });

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', '/sign-up'])(
    'ignores ?next=%s and goes to the dashboard',
    async (next) => {
      const user = userEvent.setup();
      const router = renderApp(`/sign-in?next=${encodeURIComponent(next)}`);

      await signIn(user);

      await heading('Choose how to start.');
      expect(at(router)).toBe('/dashboard');
    },
  );

  it('shows the preview note on the sign-in card', async () => {
    renderApp('/sign-in');
    await heading(/Check the battery/);
    expect(
      screen.getByText('Preview sign-in: no account is created and nothing is saved.'),
    ).toBeInTheDocument();
  });

  it('a submit with problems starts nothing', async () => {
    const user = userEvent.setup();
    renderApp('/sign-in');
    await heading(/Check the battery/);

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await screen.findByRole('alert');
    expect(stored()).toBeNull();
  });
});

describe('safeNext', () => {
  it.each([
    ['/dashboard', '/dashboard'],
    ['/dashboard/results?tab=advanced', '/dashboard/results?tab=advanced'],
    ['/quick-assessment/results#top', '/quick-assessment/results#top'],
    [null, null],
    ['', null],
    ['dashboard', null],
    ['/', null],
    ['/dashboardish', null],
    ['/dashboard/../sign-up', null],
    ['//evil.example/dashboard', null],
    ['/\\evil.example/dashboard', null],
    ['https://evil.example/dashboard', null],
    ['javascript:alert(1)', null],
  ])('%s gives %s', (value, expected) => {
    expect(safeNext(value)).toBe(expected);
  });
});

describe('header', () => {
  const banner = () => within(screen.getByRole('banner'));

  it('signed out shows Sign in and Sign up', () => {
    renderApp('/', { signedIn: false });

    expect(banner().getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    expect(banner().getByRole('link', { name: 'Sign up' })).toBeInTheDocument();
    expect(banner().queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument();
    expect(banner().queryByRole('button', { name: 'Logout' })).not.toBeInTheDocument();
  });

  it('signed in shows Dashboard and Logout instead', () => {
    renderApp('/', { signedIn: true });

    expect(banner().getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard');
    expect(banner().getByRole('button', { name: 'Logout' })).toBeInTheDocument();
    expect(banner().queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
    expect(banner().queryByRole('link', { name: 'Sign up' })).not.toBeInTheDocument();
  });

  it.each([
    [false, ['Sign up', 'Sign in'], ['Dashboard', 'Logout']],
    [true, ['Dashboard', 'Logout'], ['Sign up', 'Sign in']],
  ])('the drawer follows the same rule (signed in: %s)', async (signedIn, shown, hidden) => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    const user = userEvent.setup();
    renderApp('/', { signedIn });

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    const menu = within(screen.getByRole('dialog', { name: 'Menu' }));
    const names = [...menu.getAllByRole('link'), ...menu.queryAllByRole('button')].map(
      (element) => element.textContent,
    );

    for (const name of shown) expect(names).toContain(name);
    for (const name of hidden) expect(names).not.toContain(name);
  });

  it('Logout in the header ends the session and stays on Home', async () => {
    const user = userEvent.setup();
    const router = renderApp('/', { signedIn: true });

    await user.click(banner().getByRole('button', { name: 'Logout' }));

    await waitFor(() =>
      expect(banner().getByRole('link', { name: 'Sign in' })).toBeInTheDocument(),
    );
    expect(at(router)).toBe('/');
    expect(stored()).toBeNull();
  });
});

describe('logout from a protected page', () => {
  it('lands on Home, not on sign in, and removes the flag', async () => {
    const user = userEvent.setup();
    const router = renderApp('/dashboard/profile');
    await heading('Profile');
    const visited: string[] = [];
    const stop = router.subscribe((state) => visited.push(state.location.pathname));

    await user.click(screen.getAllByRole('button', { name: 'Logout' })[0]!);

    await heading('Know your EV battery before you buy.');
    stop();
    expect(at(router)).toBe('/');
    expect(visited).not.toContain('/sign-in');
    expect(stored()).toBeNull();
  });
});

describe('what reaches browser storage', () => {
  it('never includes a name, email, password or result, from sign in to logout', async () => {
    const writes: string[] = [];
    const original = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      writes.push(`${key}=${value}`);
      original.call(this, key, value);
    });
    const user = userEvent.setup();
    renderApp('/dashboard', {
      signedIn: false,
      results: { quick: { data: { soh_percent: 83.4567 } } },
    });

    await signIn(user);
    await heading('Choose how to start.');

    expect(writes).toEqual(['ev-insight.preview-session={"active":true,"audience":"buyer"}']);
    expect(Object.keys(window.sessionStorage)).toEqual([PREVIEW_SESSION_KEY]);
    const everything = JSON.stringify([writes, { ...window.localStorage }]);
    for (const secret of ['Sam', 'sam@example.com', 'Sup3r-secret-pass!', '83.4567']) {
      expect(everything).not.toContain(secret);
    }
    expect(document.cookie).toBe('');

    await user.click(screen.getAllByRole('button', { name: 'Logout' })[0]!);
    await heading('Know your EV battery before you buy.');
    expect(window.sessionStorage.length).toBe(0);
    spy.mockRestore();
  });
});

describe('PERSIST_PREVIEW_SESSION', () => {
  function Probe() {
    const { preview, startPreview } = useAuth();
    return (
      <button type="button" onClick={() => startPreview('seller')}>
        {preview ?? 'signed out'}
      </button>
    );
  }

  it('is on by default', () => {
    expect(PERSIST_PREVIEW_SESSION).toBe(true);
  });

  it.each([
    [true, 'seller'],
    [false, 'signed out'],
  ])('persist %s: after a remount the session reads "%s"', async (persist, after) => {
    const ui = (
      <AuthProvider persist={persist}>
        <Probe />
      </AuthProvider>
    );
    const first = render(ui);
    await userEvent.setup().click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveTextContent('seller');
    if (!persist) expect(stored()).toBeNull();

    first.unmount();
    render(ui);
    expect(screen.getByRole('button')).toHaveTextContent(after);
  });

  it('treats a stored session from the removed dealer audience as buyer', () => {
    window.sessionStorage.setItem(PREVIEW_SESSION_KEY, '{"active":true,"audience":"dealer"}');
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    expect(screen.getByRole('button')).toHaveTextContent('buyer');
  });

  it.each(['not json', 'null', '{"active":true}', '{"active":true,"audience":"admin"}'])(
    'treats a stored value of %s as signed out',
    (value) => {
      window.sessionStorage.setItem(PREVIEW_SESSION_KEY, value);
      render(
        <AuthProvider>
          <Probe />
        </AuthProvider>,
      );
      expect(screen.getByRole('button')).toHaveTextContent('signed out');
    },
  );
});
