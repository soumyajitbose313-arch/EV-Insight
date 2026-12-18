import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RouteErrorBoundary } from '@/app/RouteErrorBoundary';
import { mockHealth, renderApp } from '@/test/renderApp';

const primaryNav = () => within(screen.getByRole('navigation', { name: 'Primary' }));
// /design holds 18 theme panels, so searching it by role is slow on a busy machine.
const heading = (name: string) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 4000 });

beforeEach(() => mockHealth());

describe('routes', () => {
  it.each([
    ['/', 'Know your EV battery before you buy.', 'Home'],
    ['/quick-assessment', 'Quick Assessment', 'Quick Assessment'],
    ['/quick-assessment/results', 'Quick Assessment Results', 'Quick Assessment Results'],
    ['/advanced-analysis', 'Advanced Battery Analysis', 'Advanced Battery Analysis'],
    ['/advanced-analysis/results', 'Advanced Analysis Results', 'Advanced Analysis Results'],
    ['/sign-in', 'Welcome back. Check the battery before you buy.', 'Sign in'],
    ['/sign-up?for=seller', 'Give buyers a clear battery summary.', 'Sign up'],
    ['/dashboard', 'Choose how to start.', 'Dashboard'],
    ['/dashboard/results', 'Results', 'Results'],
    ['/dashboard/guide', 'Guide', 'Guide'],
    ['/dashboard/profile', 'Profile', 'Profile'],
    ['/design', 'Design', 'Design'],
    ['/no-such-page', 'Page not found', 'Page not found'],
  ])('renders %s with its heading and document title', async (path, title, documentTitle) => {
    renderApp(path);

    expect(await heading(title)).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe(`${documentTitle} | EV Insight`));
  });

  it('marks the current page in the site navigation', () => {
    renderApp('/');

    expect(primaryNav().getByRole('link', { name: 'Home' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(primaryNav().getByRole('link', { name: 'Quick Assessment' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('shows the assessment pages inside the dashboard, with the current item marked', async () => {
    renderApp('/advanced-analysis/results');
    await heading('Advanced Analysis Results');

    const nav = within(screen.getByRole('navigation', { name: 'Dashboard' }));
    expect(nav.getByRole('link', { name: 'Advanced Analysis' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Quick Assessment',
      'Advanced Analysis',
      'Results',
      'Guide',
      'Profile',
    ]);
    expect(nav.getByRole('button', { name: 'Logout' })).toBeInTheDocument();
  });

  it('offers sign in and sign up in the header instead of "Start assessment"', () => {
    renderApp('/');

    const banner = within(screen.getByRole('banner'));
    expect(banner.getAllByRole('link', { name: 'Sign in' })[0]).toHaveAttribute('href', '/sign-in');
    expect(banner.getAllByRole('link', { name: 'Sign up' })[0]).toHaveAttribute('href', '/sign-up');
    expect(screen.queryByRole('link', { name: 'Start assessment' })).not.toBeInTheDocument();
  });

  it('keeps the design page out of the navigation', () => {
    renderApp('/');

    expect(screen.queryByRole('link', { name: 'Design' })).not.toBeInTheDocument();
  });

  it('can be navigated with the keyboard', async () => {
    const user = userEvent.setup();
    renderApp('/', { signedIn: true });

    await user.tab(); // skip link
    await user.tab(); // wordmark
    await user.tab(); // Home
    await user.tab(); // Quick Assessment
    await user.keyboard('{Enter}');

    expect(await heading('Quick Assessment')).toBeInTheDocument();
  });

  it('returns home from the not-found page', async () => {
    const user = userEvent.setup();
    renderApp('/no-such-page');

    await user.click(screen.getByRole('link', { name: 'Go to Home' }));

    expect(await heading('Know your EV battery before you buy.')).toBeInTheDocument();
  });
});

describe('RouteErrorBoundary', () => {
  it('shows a safe message without the error details', () => {
    // React and React Router both log the thrown error; keep the output quiet.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    function Broken(): never {
      throw new Error('secret internal detail');
    }

    const router = createMemoryRouter([
      { path: '/', element: <Broken />, errorElement: <RouteErrorBoundary /> },
    ]);
    render(<RouterProvider router={router} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('link', { name: 'Go to Home' })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('secret internal detail');
  });
});
