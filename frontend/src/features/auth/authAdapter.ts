/**
 * Accounts are interface only. Every page talks to an AuthAdapter; the default
 * NotConnectedAdapter creates, stores and sends nothing.
 */

export type AuthVariant = 'buyer' | 'seller';

export type SignInInput = {
  variant: AuthVariant;
  email: string;
  password: string;
};

export type SignUpInput = SignInInput & {
  name: string;
  city?: string;
};

/** What a connected provider would expose. Holds no token or password. */
export type AuthSession = {
  variant: AuthVariant;
  displayName: string;
};

export type AuthResult =
  | { status: 'not-connected' }
  | { status: 'signed-in'; session: AuthSession }
  | { status: 'error'; message: string };

export interface AuthAdapter {
  signIn(input: SignInInput): Promise<AuthResult>;
  signUp(input: SignUpInput): Promise<AuthResult>;
  signOut(): Promise<void>;
  getSession(): Promise<AuthSession | null>;
  /** Calls back when the session changes. Returns a function that stops it. */
  onChange(listener: (session: AuthSession | null) => void): () => void;
}

export const NOT_CONNECTED_MESSAGE = 'Accounts are not connected yet. Nothing was saved.';

/**
 * The default. It ignores what it is given: no storage, no cookies, no network,
 * no logging, and never a session.
 */
export class NotConnectedAdapter implements AuthAdapter {
  async signIn(): Promise<AuthResult> {
    return { status: 'not-connected' };
  }

  async signUp(): Promise<AuthResult> {
    return { status: 'not-connected' };
  }

  async signOut(): Promise<void> {}

  async getSession(): Promise<AuthSession | null> {
    return null;
  }

  onChange(): () => void {
    return () => {};
  }
}

/*
 * ============================================================================
 * AUTH PROVIDER HOOK-UP POINT
 * To connect real accounts, write a class that implements AuthAdapter (for
 * example around the chosen provider's SDK) and return it here. Nothing else
 * in the app needs to change. The provider must keep tokens in secure,
 * HTTP-only cookies or its own SDK storage; never put passwords, tokens or
 * emails in localStorage, sessionStorage or the address bar.
 * ============================================================================
 */
export function createAuthAdapter(): AuthAdapter {
  return new NotConnectedAdapter();
}
