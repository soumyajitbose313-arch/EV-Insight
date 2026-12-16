import { Outlet, ScrollRestoration } from 'react-router';

import { PageTransition } from '@/components/motion/PageTransition';
import { SiteHeader } from '@/layouts/SiteHeader';

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface-raised focus:p-3 focus:font-bold"
      >
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      {/* There is no footer: a page ends at this line. */}
      <div
        aria-hidden="true"
        className="edge-glow border-t pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
      />
      {/* Every fresh load has the key "default", so use the address for those. */}
      <ScrollRestoration getKey={({ key, pathname }) => (key === 'default' ? pathname : key)} />
    </div>
  );
}
