import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';

import { Icon } from '@/components/ui/Icon';
import { useMediaQuery } from '@/hooks/useMediaQuery';

export const roundButton =
  'flex size-11 shrink-0 items-center justify-center rounded-full border border-muted transition-colors hover:border-accent';

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  label: string;
  side?: 'left' | 'right';
  children: ReactNode;
};

/**
 * Full-height panel for screens under 1024 px. A modal dialog, so the browser
 * keeps focus inside and Escape closes it. A press on the shaded area closes it.
 */
export function Drawer({ open, onClose, label, side = 'right', children }: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const wide = useMediaQuery('(min-width: 64rem)');

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    // The links are on screen at this width; a hidden modal would block them.
    if (wide && open) onClose();
  }, [wide, open, onClose]);

  // The dialog itself is only hit outside its content, on the backdrop.
  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    // The backdrop press is extra: Escape and the close button do the same.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-label={label}
      className={`drawer ${side === 'left' ? 'drawer-left' : ''}`}
      onClose={onClose}
      onClick={closeOnBackdrop}
    >
      {open ? (
        <div className="flex min-h-full flex-col gap-6">
          <button
            type="button"
            className={`${side === 'left' ? 'mr-auto' : 'ml-auto'} ${roundButton}`}
            aria-label="Close menu"
            onClick={onClose}
          >
            <Icon>
              <path d="M6 6l12 12M18 6 6 18" />
            </Icon>
          </button>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}

export function MenuButton({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      className={roundButton}
      aria-label="Open menu"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onOpen}
    >
      <Icon>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </Icon>
    </button>
  );
}
