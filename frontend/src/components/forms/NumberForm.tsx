import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import {
  useForm,
  type DefaultValues,
  type FieldErrors,
  type Path,
  type Resolver,
} from 'react-hook-form';
import { Link } from 'react-router';
import type { ZodType } from 'zod';

import { Spinner } from '@/components/feedback/Spinner';
import { FloatingField } from '@/components/forms/FloatingField';
import { Reveal } from '@/components/motion/Reveal';
import { Button, ButtonLink } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import type { ApiProblem } from '@/services/apiError';

export type NumberFieldSpec<Name extends string> = {
  name: Name;
  label: string;
  /** The unit, shown inside the box. */
  suffix?: string;
  /** Shown after a message from the service, so it always names what is expected. */
  expected: string;
  /** The name the backend uses for this field, when it is not `name`. */
  apiName?: string;
  /** See FloatingField. */
  fitLabel?: boolean;
};

type NumberFormProps<Values extends Record<string, string>> = {
  /** Accessible name of the form. */
  name: string;
  /** In page order, which is also the order of the error summary. */
  fields: readonly NumberFieldSpec<keyof Values & string>[];
  schema: ZodType;
  initial: Values;
  /** Keeps what is typed in memory, so a visit to the Guide loses nothing. */
  onDraft: (values: Values) => void;
  submit: (values: Values) => Promise<ApiProblem | null>;
  pending: boolean;
  problem: ApiProblem | null;
  reset: () => void;
  submitLabel: string;
  pendingLabel: string;
  /** Shown under the button while the request runs. */
  waiting?: ReactNode;
  /** One short line at the top of the card. */
  notice?: ReactNode;
  saveOption?: ReactNode;
  guideLabel: string;
  /** Set when a 503 has its own message and a way to another page. */
  unavailable?: { message: string; to: string; action: string };
};

function problemMessage(problem: ApiProblem, onField: boolean, unavailable?: string): string {
  switch (problem.kind) {
    case 'network':
      return 'Could not reach the service. Check your connection and try again.';
    case 'http':
      if (unavailable) return unavailable;
      if (problem.status === 422 && onField) {
        return 'The service did not accept some of the values. Correct the marked fields and try again.';
      }
      if (problem.status === 400 || problem.status === 422) {
        return 'The service could not accept these values. Check them and try again.';
      }
      return 'Something went wrong on the service. Your values are still here. Try again in a moment.';
    default:
      return 'The service sent an answer this page could not read. Your values are still here.';
  }
}

/** One glass card of required number boxes, with its errors and its submit button. */
export function NumberForm<Values extends Record<string, string>>({
  name,
  fields,
  schema,
  initial,
  onDraft,
  submit,
  pending,
  problem,
  reset,
  submitLabel,
  pendingLabel,
  waiting,
  notice,
  saveOption,
  guideLabel,
  unavailable,
}: NumberFormProps<Values>) {
  const id = useId();
  const problemRef = useRef<HTMLDivElement>(null);
  const { register, handleSubmit, setError, subscribe, getValues, formState } = useForm<Values>({
    defaultValues: initial as DefaultValues<Values>,
    resolver: zodResolver(schema as never) as unknown as Resolver<Values>,
    // Focus is moved by hand, so it follows page order for service errors too.
    shouldFocusError: false,
  });
  const errors = formState.errors as Partial<Record<string, { message?: string }>>;

  useEffect(
    () => subscribe({ formState: { values: true }, callback: () => onDraft({ ...getValues() }) }),
    [subscribe, getValues, onDraft],
  );

  const fieldFor = (path: string | undefined) => {
    const last = path?.split('.').at(-1);
    return fields.find((field) => (field.apiName ?? field.name) === last);
  };
  const onField =
    problem?.kind === 'http' &&
    problem.status === 422 &&
    problem.details.some((detail) => fieldFor(detail.field));

  useEffect(() => {
    // Errors that belong to a field focus that field. Any other failure takes the focus itself.
    if (problem && !onField) problemRef.current?.focus();
  }, [problem, onField]);

  const fieldId = (field: string) => `${id}-${field}`;
  const focusField = (field: string) => document.getElementById(fieldId(field))?.focus();

  const onValid = async (values: Values) => {
    const found = await submit(values);
    if (found?.kind !== 'http' || found.status !== 422) return;

    for (const detail of found.details) {
      const field = fieldFor(detail.field);
      if (!field) continue;
      const base = detail.message ?? detail.issue ?? 'The service did not accept this value.';
      setError(field.name as string as Path<Values>, {
        type: 'server',
        message: `${base.replace(/\.?$/, '.')} ${field.expected}`,
      });
    }
    const first = fields.find((field) => found.details.some((d) => fieldFor(d.field) === field));
    if (first) focusField(first.name);
  };

  const onInvalid = (found: FieldErrors<Values>) => {
    reset();
    const first = fields.find((field) => (found as Record<string, unknown>)[field.name]);
    if (first) focusField(first.name);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (pending) {
      event.preventDefault();
      return;
    }
    void handleSubmit(onValid as never, onInvalid)(event);
  };

  const invalid = fields.filter((field) => errors[field.name]?.message);
  const isUnavailable =
    unavailable !== undefined &&
    problem?.kind === 'http' &&
    (problem.code === 'ML_MODEL_UNAVAILABLE' || (problem.status === 503 && !problem.code));

  return (
    <Reveal className="max-w-3xl">
      <GlassCard className="p-5 sm:p-8">
        <form
          noValidate
          autoComplete="off"
          aria-label={name}
          className="space-y-6"
          onSubmit={onSubmit}
        >
          {notice}
          {saveOption}
          <div className="grid gap-4 md:grid-cols-2">
            {fields.map((field) => (
              <FloatingField
                key={field.name}
                id={fieldId(field.name)}
                label={field.label}
                autoComplete="off"
                inputMode="decimal"
                required
                registration={register(field.name as string as Path<Values>)}
                error={errors[field.name]?.message}
                {...(field.suffix ? { suffix: field.suffix } : {})}
                {...(field.fitLabel ? { fitLabel: true } : {})}
              />
            ))}
          </div>

          {invalid.length > 0 ? (
            <div
              role="alert"
              aria-labelledby={`${id}-summary`}
              className="rounded-xl border-2 border-text bg-surface p-4"
            >
              <h3 id={`${id}-summary`} className="text-base">
                <span aria-hidden="true">✕ </span>
                {invalid.length === 1 ? 'There is a problem' : 'There are problems'}
              </h3>
              <ul className="mt-2 space-y-1 text-sm">
                {invalid.map((field) => (
                  <li key={field.name}>
                    <a
                      className="link"
                      href={`#${fieldId(field.name)}`}
                      onClick={(event) => {
                        event.preventDefault();
                        focusField(field.name);
                      }}
                    >
                      {field.label}: {errors[field.name]?.message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {problem && problem.kind !== 'canceled' ? (
            <div
              ref={problemRef}
              tabIndex={-1}
              role="alert"
              className="space-y-3 rounded-xl border-2 border-text bg-surface p-4"
            >
              <p className="font-bold">
                <span aria-hidden="true">✕ </span>
                {problemMessage(problem, onField, isUnavailable ? unavailable.message : undefined)}
              </p>
              {'requestId' in problem && problem.requestId ? (
                <p className="text-sm text-muted">
                  Request ID: <span className="font-mono break-all">{problem.requestId}</span>
                </p>
              ) : null}
              {problem.kind === 'network' || isUnavailable ? (
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" variant="outline">
                    Try again
                  </Button>
                  {isUnavailable ? (
                    <ButtonLink to={unavailable.to} variant="outline">
                      {unavailable.action}
                    </ButtonLink>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <Button type="submit" disabled={pending} aria-busy={pending}>
              {pending ? <Spinner /> : null}
              {pending ? pendingLabel : submitLabel}
            </Button>
            <Link to="/dashboard/guide" className="link inline-flex min-h-11 items-center text-sm">
              {guideLabel}
            </Link>
          </div>
          <div aria-live="polite" className="empty:hidden">
            {pending ? waiting : null}
          </div>
        </form>
      </GlassCard>
    </Reveal>
  );
}
