import type { ApiWarning, QuickAssessmentData } from '@/types/responses';

export const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

// Groups thousands but never rounds: the figure is shown as the backend sent it.
const formatter = new Intl.NumberFormat('en', { maximumFractionDigits: 20 });

export const formatValue = (value: number) => formatter.format(value);

export const warningText = (warning: ApiWarning) =>
  typeof warning === 'string' ? warning : (warning.message ?? warning.code ?? 'Warning');

/**
 * "34 kWh measured / 40 kWh original = 85%", built only from numbers in the
 * response. Null when any of the three is missing: the line is then hidden.
 */
export function formulaLine(data: QuickAssessmentData): string | null {
  const { current_measured_capacity_kwh: measured, original_capacity_kwh: original } = data;
  const soh = data.soh_percent;
  if (!isNumber(measured) || !isNumber(original) || !isNumber(soh)) return null;
  return `${formatValue(measured)} kWh measured / ${formatValue(original)} kWh original = ${formatValue(soh)}%`;
}

/** A plain-language sentence. Every number in it comes from the response. */
export function resultSentence(data: QuickAssessmentData): string {
  const { current_measured_capacity_kwh: measured, original_capacity_kwh: original } = data;
  const soh = data.soh_percent;
  const parts: string[] = [];

  if (isNumber(measured) && isNumber(original) && isNumber(soh)) {
    parts.push(
      `The measured capacity is ${formatValue(measured)} kWh, which is ${formatValue(soh)}% of the original ${formatValue(original)} kWh.`,
    );
  } else if (isNumber(soh)) {
    parts.push(`The returned state of health is ${formatValue(soh)}%.`);
  } else {
    parts.push('The response did not include a state of health figure.');
  }

  if (data.warnings && data.warnings.length > 0) {
    parts.push(
      'The backend also returned warnings, listed below. Read them before using this result.',
    );
  }

  return parts.join(' ');
}
