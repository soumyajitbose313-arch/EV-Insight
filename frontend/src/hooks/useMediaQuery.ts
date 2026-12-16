import { useCallback, useSyncExternalStore } from 'react';

const match = (query: string) =>
  typeof window.matchMedia === 'function' ? window.matchMedia(query) : null;

/** Follows a media query live. False where media queries are not supported. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = match(query);
      list?.addEventListener('change', onChange);
      return () => list?.removeEventListener('change', onChange);
    },
    [query],
  );

  return useSyncExternalStore(subscribe, () => match(query)?.matches ?? false);
}

export const usePrefersReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');
