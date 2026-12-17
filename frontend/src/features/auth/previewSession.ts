/**
 * The front-end-only "preview session" behind the sign-in gate. It is not an
 * account and not security. The only things that may be stored are a yes/no
 * flag and the audience: never an email, name, password, token or result.
 */
import type { AuthVariant } from '@/features/auth/authAdapter';

export const PREVIEW_SESSION_KEY = 'ev-insight.preview-session';

const AUDIENCES: readonly string[] = ['buyer', 'seller'] satisfies AuthVariant[];

export const isAudience = (value: unknown): value is AuthVariant =>
  typeof value === 'string' && AUDIENCES.includes(value);

/** The audience of the stored session, or null when there is none or it is malformed. */
export function readPreviewSession(): AuthVariant | null {
  try {
    const stored: unknown = JSON.parse(
      window.sessionStorage.getItem(PREVIEW_SESSION_KEY) ?? 'null',
    );
    if (typeof stored !== 'object' || stored === null) return null;
    const { active, audience: saved } = stored as Record<string, unknown>;
    // A session saved before the dealer audience was removed continues as a buyer.
    const audience = saved === 'dealer' ? 'buyer' : saved;
    return active === true && isAudience(audience) ? audience : null;
  } catch {
    // Storage can be blocked, and the stored text may not be JSON.
    return null;
  }
}

export function writePreviewSession(audience: AuthVariant | null): void {
  try {
    if (audience === null) window.sessionStorage.removeItem(PREVIEW_SESSION_KEY);
    else {
      window.sessionStorage.setItem(
        PREVIEW_SESSION_KEY,
        JSON.stringify({ active: true, audience }),
      );
    }
  } catch {
    // Blocked storage: the session still works in memory.
  }
}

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
