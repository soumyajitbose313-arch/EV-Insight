import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { mockHealth, renderApp } from '@/test/renderApp';

beforeEach(() => mockHealth());

const tab = (name: string) => screen.getByRole('tab', { name });

describe('hero', () => {
  it('moves to the next picture when the progress ends, and wraps around', () => {
    renderApp('/');
    const dots = within(screen.getByRole('group', { name: 'Hero pictures' }));
    const current = () =>
      dots.getAllByRole('button').findIndex((dot) => dot.getAttribute('aria-current') === 'true');
    const finish = () => {
      const bar = document.querySelector('.hero-progress');
      // React listens for the prefixed name in jsdom, which has no AnimationEvent.
      if (bar) fireEvent(bar, new Event('webkitAnimationEnd', { bubbles: true }));
    };

    expect(current()).toBe(0);
    finish();
    expect(current()).toBe(1);
    finish();
    finish();
    expect(current()).toBe(0);
  });

  it('pauses while the buttons have focus, and from its own button', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const paused = () => document.querySelector('.hero-progress')?.getAttribute('data-paused');
    expect(paused()).toBe('false');

    const [start] = screen.getAllByRole('link', { name: 'Start Quick Assessment' });
    fireEvent.focus(start!);
    expect(paused()).toBe('true');
    fireEvent.blur(start!);
    expect(paused()).toBe('false');

    await user.click(screen.getByRole('button', { name: 'Pause moving content' }));
    await user.unhover(screen.getByRole('button', { name: 'Play moving content' }));
    expect(document.querySelector('.ticker')).toHaveAttribute('data-paused', 'true');
  });
});

describe('who is it for', () => {
  it('opens the tab named in the address', () => {
    renderApp('/?for=seller');
    expect(tab('Seller')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Seller' })).toHaveTextContent(
      'Give buyers a clear battery summary.',
    );
  });

  it.each(['dealer', 'admin'])('?for=%s falls back to Buyer', (value) => {
    renderApp(`/?for=${value}`);
    expect(tab('Buyer')).toHaveAttribute('aria-selected', 'true');
  });

  it('works with two tabs by keyboard, and updates the address', async () => {
    const user = userEvent.setup();
    const router = renderApp('/');

    tab('Buyer').focus();
    await user.keyboard('{ArrowRight}');
    expect(tab('Seller')).toHaveFocus();
    expect(router.state.location.search).toBe('?for=seller');

    const list = within(screen.getByRole('tablist', { name: /points of view/ }));
    expect(list.getAllByRole('tab').map((item) => item.textContent)).toEqual(['Buyer', 'Seller']);

    await user.keyboard('{ArrowRight}');
    expect(tab('Buyer')).toHaveFocus();
    expect(tab('Buyer')).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowLeft}');
    expect(tab('Seller')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(tab('Buyer')).toHaveFocus();
    await user.keyboard('{End}');
    expect(tab('Seller')).toHaveAttribute('aria-selected', 'true');
  });
});

describe('decorative content', () => {
  it('labels every example as illustrative', () => {
    renderApp('/');

    const figures = screen.getAllByRole('figure');
    expect(figures.length).toBeGreaterThan(0);
    figures.forEach((figure) =>
      expect(figure).toHaveTextContent('Illustrative example, not a real result'),
    );
  });

  it('shows four vehicle boxes with no links or buttons', () => {
    renderApp('/');

    const section = screen.getByText('Illustration only, not a vehicle lookup').closest('section');
    const boxes = within(section!);
    expect(boxes.getAllByRole('listitem')).toHaveLength(4);
    expect(boxes.queryByRole('link')).not.toBeInTheDocument();
    expect(boxes.queryByRole('button')).not.toBeInTheDocument();
  });

  it('describes a pack part when its marker is pressed', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(screen.getByRole('button', { name: 'BMS' }));

    expect(screen.getByRole('button', { name: 'BMS' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: 'Battery management system' })).toBeInTheDocument();
  });

  it('gives every picture alt text', () => {
    renderApp('/');
    document.querySelectorAll('img').forEach((img) => expect(img.alt).not.toBe(''));
  });
});

describe('service status', () => {
  it('shows no status for the API or the model', () => {
    renderApp('/');

    expect(screen.queryByText(/unknown/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^API/)).not.toBeInTheDocument();
    expect(screen.queryByText(/ML model|Advanced Analysis model/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check again' })).not.toBeInTheDocument();
  });
});

describe('mobile menu', () => {
  it('opens a dialog and closes it when a link is chosen', async () => {
    // jsdom has no modal dialogs.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    const user = userEvent.setup();
    renderApp('/', { signedIn: true });

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    const menu = within(screen.getByRole('dialog', { name: 'Menu' }));
    await user.click(menu.getByRole('link', { name: 'Advanced Analysis' }));

    expect(
      // The dashboard pages load on demand, which can be slow on a busy machine.
      await screen.findByRole(
        'heading',
        { level: 1, name: 'Advanced Battery Analysis' },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
