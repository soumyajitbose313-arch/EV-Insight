import { useEffect } from 'react';

const APP_NAME = 'EV Insight';

export const DEFAULT_DESCRIPTION =
  'Estimate EV battery health and range from a measured capacity, with the assumptions and limits shown next to the result.';

function setMeta(selector: string, content: string) {
  document.querySelector(selector)?.setAttribute('content', content);
}

/** Sets the page title and description, and the matching social preview tags. */
export function useDocumentTitle(pageTitle: string, description: string = DEFAULT_DESCRIPTION) {
  useEffect(() => {
    const title = `${pageTitle} | ${APP_NAME}`;
    document.title = title;
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
  }, [pageTitle, description]);
}
