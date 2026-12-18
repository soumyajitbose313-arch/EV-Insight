import { z } from 'zod';

import type { AuthVariant } from '@/features/auth/accountApi';

export type AuthMode = 'sign-in' | 'sign-up';

/** Every field any variant can show. Which ones appear depends on the variant and mode. */
export type AuthFormValues = {
  name: string;
  email: string;
  password: string;
  city: string;
  confirmPassword: string;
  consent: boolean;
};

export const EMPTY_VALUES: AuthFormValues = {
  name: '',
  email: '',
  password: '',
  city: '',
  confirmPassword: '',
  consent: false,
};

export const PASSWORD_MIN_LENGTH = 8;

const required = (message: string) => z.string().trim().min(1, message);
const ignored = z.unknown();

export function buildAuthSchema(variant: AuthVariant, mode: AuthMode) {
  const signUp = mode === 'sign-up';

  return z
    .object({
      name: signUp ? required('Enter your name.').pipe(z.string().max(100)) : ignored,
      email: required('Enter your email address.').pipe(
        z.email('Enter an email address in the form name@example.com.'),
      ),
      password: signUp
        ? z.string().min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
        : z.string().min(1, 'Enter your password.'),
      city:
        signUp && variant === 'seller'
          ? required('Enter your city.').pipe(z.string().max(100))
          : ignored,
      confirmPassword: signUp ? z.string().min(1, 'Enter your password again.') : ignored,
      consent: signUp ? z.literal(true, 'Tick the box to confirm you have read this.') : ignored,
    })
    .refine((values) => !signUp || values.password === values.confirmPassword, {
      path: ['confirmPassword'],
      message: 'The two passwords do not match.',
    });
}

export type PasswordStrength = { level: 0 | 1 | 2 | 3; label: string; hint: string };

/** A hint only, worked out in the browser and kept nowhere. */
export function passwordStrength(password: string): PasswordStrength {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      level: 0,
      label: 'Too short',
      hint: `Use at least ${PASSWORD_MIN_LENGTH} characters.`,
    };
  }

  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((kind) =>
    kind.test(password),
  ).length;
  const score = kinds + (password.length >= 12 ? 1 : 0);

  if (score >= 4) return { level: 3, label: 'Strong', hint: 'Long and varied.' };
  if (score >= 3) return { level: 2, label: 'Fair', hint: 'Make it longer for a stronger one.' };
  return {
    level: 1,
    label: 'Weak',
    hint: 'Mix capitals, numbers and symbols, or make it longer.',
  };
}
