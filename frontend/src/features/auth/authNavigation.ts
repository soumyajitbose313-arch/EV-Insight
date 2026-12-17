import type { AuthVariant } from '@/features/auth/accountApi';

const AUDIENCES: readonly string[] = ['buyer', 'seller'] satisfies AuthVariant[];

export const isAudience = (value: unknown): value is AuthVariant =>
  typeof value === 'string' && AUDIENCES.includes(value);

export const isProtectedPath = (pathname: string) =>
  /^\/(dashboard|quick-assessment|advanced-analysis)(\/|$)/i.test(pathname);

/**
 * The `?next=` destination, if it is one of this site's protected pages.
 * Anything else, including another website, is ignored.
 */
export function safeNext(value: string | null): string | null {
  if (!value?.startsWith('/')) return null;
  const base = 'https://same-site.invalid';
  try {
    const url = new URL(value, base);
    if (url.origin !== base || !isProtectedPath(url.pathname)) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
