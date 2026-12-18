import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { FloatingField } from '@/components/forms/FloatingField';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { accountApi, type AuthVariant } from '@/features/auth/accountApi';
import { friendlyApiError } from '@/services/apiError';
import { useAuth } from '@/features/auth/AuthProvider';
import { safeNext } from '@/features/auth/authNavigation';
import {
  buildAuthSchema,
  EMPTY_VALUES,
  passwordStrength,
  type AuthFormValues,
  type AuthMode,
} from '@/features/auth/schemas';

type FieldName = keyof AuthFormValues;

const ORDER: readonly FieldName[] = [
  'name',
  'city',
  'email',
  'password',
  'confirmPassword',
  'consent',
];

const LABELS: Record<FieldName, string> = {
  name: 'Name',
  city: 'City',
  email: 'Email address',
  password: 'Password',
  confirmPassword: 'Confirm password',
  consent: 'Confirmation',
};

function Spinner() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 animate-[spin_800ms_linear_infinite] motion-reduce:animate-none"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <path d="M12 3a9 9 0 1 1-9 9" strokeLinecap="round" />
    </svg>
  );
}

function ShowPasswordButton({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="flex size-11 items-center justify-center rounded-lg text-muted transition-colors hover:text-accent-strong"
      aria-label={shown ? 'Hide password' : 'Show password'}
      aria-pressed={shown}
      onClick={onToggle}
    >
      <Icon>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        {shown ? null : <path d="M4 4l16 16" />}
      </Icon>
    </button>
  );
}

function StrengthHint({ password }: { password: string }) {
  const strength = passwordStrength(password);

  return (
    <div aria-live="polite">
      <div aria-hidden="true" className="mb-1 flex gap-1">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={`h-1 flex-1 rounded-full ${strength.level >= step ? 'bg-accent' : 'bg-border'}`}
          />
        ))}
      </div>
      <p>
        <strong>Password strength: {strength.label}.</strong> {strength.hint}
      </p>
    </div>
  );
}

type AuthFormProps = { variant: AuthVariant; mode: AuthMode };

export function AuthForm({ variant, mode }: AuthFormProps) {
  const id = useId();
  const navigate = useNavigate();
  const { setAccount } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const summaryRef = useRef<HTMLDivElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const signUp = mode === 'sign-up';

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting, submitCount },
  } = useForm<AuthFormValues>({
    defaultValues: EMPTY_VALUES,
    resolver: zodResolver(buildAuthSchema(variant, mode)) as unknown as Resolver<AuthFormValues>,
  });
  const password = useWatch({ control, name: 'password' });

  const errorList = ORDER.filter((name) => errors[name]?.message);

  useEffect(() => {
    if (submitCount > 0 && errorList.length > 0) summaryRef.current?.focus();
    // Only after a submit, not on every change of the errors.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitCount]);

  const clearPasswords = () => {
    setValue('password', '');
    setValue('confirmPassword', '');
  };

  const onValid = async (values: AuthFormValues) => {
    setStatus(null);
    const email = values.email.trim();
    try {
      if (signUp) {
        const { data } = await accountApi.signUp({
          email,
          password: values.password,
          variant,
          name: values.name.trim(),
          ...(variant === 'seller' ? { city: values.city.trim() } : {}),
        });
        setStatus(data.message);
        if (data.user) {
          setAccount(data.user);
          await navigate(next ?? '/dashboard');
        }
      } else {
        setAccount(await accountApi.signIn(email, values.password));
        await navigate(next ?? '/dashboard');
      }
    } catch (error) {
      setStatus(friendlyApiError(error));
    } finally {
      clearPasswords();
    }
  };

  // Passwords are cleared after every submit, valid or not.
  const onInvalid = () => clearPasswords();

  const otherQuery = new URLSearchParams({ for: variant, ...(next ? { next } : {}) }).toString();

  const fieldId = (name: FieldName) => `${id}-${name}`;
  const message = (name: FieldName) => errors[name]?.message;

  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(onValid, onInvalid)}>
      {errorList.length > 0 ? (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          aria-labelledby={`${id}-summary`}
          className="rounded-xl border-2 border-text bg-surface p-4"
        >
          <h3 id={`${id}-summary`} className="text-base">
            <span aria-hidden="true">✕ </span>
            {errorList.length === 1 ? 'There is a problem' : 'There are problems'}
          </h3>
          <ul className="mt-2 space-y-1 text-sm">
            {errorList.map((name) => (
              <li key={name}>
                <a
                  className="link"
                  href={`#${fieldId(name)}`}
                  onClick={(event) => {
                    event.preventDefault();
                    document.getElementById(fieldId(name))?.focus();
                  }}
                >
                  {LABELS[name]}: {message(name)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {signUp ? (
          <div className="sm:col-span-2">
            <FloatingField
              id={fieldId('name')}
              label={LABELS.name}
              autoComplete="name"
              registration={register('name')}
              error={message('name')}
            />
          </div>
        ) : null}
        {signUp && variant === 'seller' ? (
          <div className="sm:col-span-2">
            <FloatingField
              id={fieldId('city')}
              label={LABELS.city}
              autoComplete="address-level2"
              registration={register('city')}
              error={message('city')}
            />
          </div>
        ) : null}
        <div className="sm:col-span-2">
          <FloatingField
            id={fieldId('email')}
            label={LABELS.email}
            type="email"
            autoComplete="email"
            registration={register('email')}
            error={message('email')}
          />
        </div>
        <div className="sm:col-span-2">
          <FloatingField
            id={fieldId('password')}
            label={LABELS.password}
            type={showPassword ? 'text' : 'password'}
            autoComplete={signUp ? 'new-password' : 'current-password'}
            registration={register('password')}
            error={message('password')}
            hint={signUp ? <StrengthHint password={password} /> : undefined}
            trailing={
              <ShowPasswordButton
                shown={showPassword}
                onToggle={() => setShowPassword((shown) => !shown)}
              />
            }
          />
        </div>
        {signUp ? (
          <div className="sm:col-span-2">
            <FloatingField
              id={fieldId('confirmPassword')}
              label={LABELS.confirmPassword}
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              registration={register('confirmPassword')}
              error={message('confirmPassword')}
            />
          </div>
        ) : null}
      </div>

      {signUp ? (
        <div>
          <div className="flex items-start gap-3">
            {/* A 44 px press area around the 24 px box. It has no text of its own,
                so the field's name comes from the text label below. */}
            <label className="-m-2.5 flex size-11 shrink-0 cursor-pointer items-center justify-center">
              <input
                {...register('consent')}
                id={fieldId('consent')}
                type="checkbox"
                className="size-6"
                aria-invalid={message('consent') ? true : undefined}
                aria-describedby={message('consent') ? `${fieldId('consent')}-error` : undefined}
              />
            </label>
            <label htmlFor={fieldId('consent')} className="text-sm">
              I understand that EV Insight gives estimates and that saved reports belong to my
              account.
            </label>
          </div>
          {message('consent') ? (
            <p id={`${fieldId('consent')}-error`} className="mt-1.5 text-sm font-bold">
              <span aria-hidden="true">✕ </span>Error: {message('consent')}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* The button's lean wrapper is inline; this makes the button full width. */}
      <div className="[&>span]:w-full">
        <Button type="submit" className="w-full" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? <Spinner /> : null}
          {isSubmitting
            ? signUp
              ? 'Creating account'
              : 'Signing in'
            : signUp
              ? 'Create account'
              : 'Sign in'}
        </Button>
      </div>

      {signUp ? null : (
        <p className="flex flex-wrap gap-4 text-sm">
          <Link className="link" to="/auth/recover">
            Forgot password?
          </Link>
        </p>
      )}

      <p role="status" className="text-sm empty:hidden">
        {status ??
          (params.has('confirmed')
            ? 'Email confirmed. Sign in to continue.'
            : params.has('reset')
              ? 'Password updated. Sign in with your new password.'
              : null)}
      </p>

      <p className="text-sm text-muted">
        {signUp ? 'Already have an account? ' : 'New to EV Insight? '}
        <Link className="link font-bold" to={`${signUp ? '/sign-in' : '/sign-up'}?${otherQuery}`}>
          {signUp ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </form>
  );
}
