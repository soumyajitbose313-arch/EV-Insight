import { setupServer } from 'msw/node';

/** Mock server for tests only. Each test registers the handlers it needs. */
export const server = setupServer();
