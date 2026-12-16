import type { CSSProperties, ReactNode } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';

type FloatingFieldProps = {
  id: string;
  label: string;
  registration: UseFormRegisterReturn;
  type?: 'text' | 'email' | 'password';
  autoComplete: string;
  error?: string | undefined;
  /** Shown under the field and read with it. */
  hint?: ReactNode;
  /** A control inside the field's right edge, such as a show-password button. */
  trailing?: ReactNode;
  inputMode?: 'decimal' | 'numeric' | 'text';
  /** The unit, shown inside the field's right edge and read with the field. */
  suffix?: string;
  required?: boolean;
  /** For a long label beside a unit: the resting label shrinks to fit on a narrow screen. */
  fitLabel?: boolean;
};

/** Text field whose label rests inside it and floats up on focus or input. */
export function FloatingField({
  id,
  label,
  registration,
  type = 'text',
  autoComplete,
  error,
  hint,
  trailing,
  inputMode,
  suffix,
  required,
  fitLabel,
}: FloatingFieldProps) {
  const describedBy = [
    suffix ? `${id}-unit` : null,
    hint ? `${id}-hint` : null,
    error ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div>
      <div
        className={fitLabel ? 'field field-fit' : 'field'}
        style={
          fitLabel
            ? ({
                '--field-suffix': `calc(${suffix?.length ?? 0}ch + 1.25rem)`,
                // Roughly the label's width in ems, in this font.
                '--field-label-ems': label.length * 0.52,
              } as CSSProperties)
            : undefined
        }
      >
        <input
          {...registration}
          id={id}
          type={type}
          autoComplete={autoComplete}
          inputMode={inputMode}
          aria-required={required || undefined}
          style={suffix ? { paddingRight: `calc(${suffix.length}ch + 1.5rem)` } : undefined}
          // A space keeps :placeholder-shown working; the label is the real prompt.
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={trailing ? 'pr-14' : ''}
        />
        <label htmlFor={id}>{label}</label>
        {trailing ? <div className="absolute top-1.5 right-1.5">{trailing}</div> : null}
        {suffix ? (
          <span
            id={`${id}-unit`}
            className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-sm text-muted"
          >
            {suffix}
          </span>
        ) : null}
      </div>
      {hint ? (
        <div id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </div>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-bold">
          <span aria-hidden="true">✕ </span>Error: {error}
        </p>
      ) : null}
    </div>
  );
}
