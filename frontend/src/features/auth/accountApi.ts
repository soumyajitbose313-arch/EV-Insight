import {
  isSignedOut,
  privateRequest,
  sessionRequest,
  withSessionLock,
} from '@/services/privateApi';

export type AvatarChoice = 'battery' | 'bolt' | 'car' | 'leaf' | 'wheel';
export type AuthVariant = 'buyer' | 'seller';
export type Account = {
  id: string;
  email: string;
  display_name: string;
  avatar_id?: AvatarChoice;
  city: string | null;
  variant: AuthVariant;
};

export async function getAccount() {
  try {
    const { data } = await sessionRequest<{ user: Account }>('/auth/session');
    return data.user;
  } catch (error) {
    if (isSignedOut(error)) return null;
    throw error;
  }
}

export const accountApi = {
  async updateAvatar(avatar_id: AvatarChoice, signal: AbortSignal) {
    const { data } = await sessionRequest<{ user: Account }>('/auth/profile', {
      method: 'POST',
      data: { avatar_id },
      signal,
    });
    return data.user;
  },
  async signIn(email: string, password: string) {
    const { data } = await withSessionLock(() =>
      privateRequest<{ user: Account }>('/auth/sign-in', {
        method: 'POST',
        data: { email, password },
      }),
    );
    return data.user;
  },
  async signOut() {
    const { data } = await withSessionLock(() =>
      privateRequest<{ message?: string }>('/auth/sign-out', { method: 'POST' }),
    );
    return data.message;
  },
  signUp(data: {
    email: string;
    password: string;
    name: string;
    variant: AuthVariant;
    city?: string;
  }) {
    return privateRequest<{ message: string; user?: Account }>('/auth/sign-up', { method: 'POST', data });
  },
  requestEmail(action: 'recover' | 'resend', email: string) {
    return privateRequest<{ message: string }>(`/auth/${action}`, {
      method: 'POST',
      data: { email },
    });
  },
  confirm(credential: { token_hash: string } | { code: string }, type: 'email' | 'recovery') {
    return privateRequest('/auth/confirm', { method: 'POST', data: { ...credential, type } });
  },
  reset(password: string) {
    return privateRequest('/auth/reset', { method: 'POST', data: { password } });
  },
};
