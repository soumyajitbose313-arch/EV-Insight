export const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/quick-assessment', label: 'Quick Assessment' },
  { to: '/advanced-analysis', label: 'Advanced Analysis' },
] as const;

/** A results page counts as part of its section. */
export const isCurrent = (to: string, pathname: string) =>
  to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);
