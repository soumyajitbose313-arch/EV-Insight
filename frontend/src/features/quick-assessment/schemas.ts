import { between, numberFormSchema, parseNumber, positive } from '@/lib/numberFields';
import type { QuickAssessmentPayload } from '@/types/requests';

export type FieldName =
  'original_capacity_kwh' | 'current_measured_capacity_kwh' | 'state_of_charge_percent' | 'driving';

export type QuickFormValues = Record<FieldName, string>;

export const EMPTY_VALUES: QuickFormValues = {
  original_capacity_kwh: '',
  current_measured_capacity_kwh: '',
  state_of_charge_percent: '',
  driving: '',
};

export const quickFormSchema = numberFormSchema<FieldName>({
  original_capacity_kwh: {
    message: 'Enter the original capacity in kWh, as a number greater than 0.',
    ok: positive,
  },
  current_measured_capacity_kwh: {
    message: 'Enter the current measured capacity in kWh, as a number greater than 0.',
    ok: positive,
  },
  state_of_charge_percent: {
    message: 'Enter the state of charge in %, as a number from 0 to 100.',
    ok: between(0, 100),
  },
  driving: {
    message: 'Enter the driving consumption in kWh/100 km, as a number greater than 0.',
    ok: positive,
  },
});

/** The nested request body of PRD section 5.3. Call it only with values the schema accepted. */
export function toPayload(values: QuickFormValues): QuickAssessmentPayload {
  return {
    battery: {
      original_capacity_kwh: parseNumber(values.original_capacity_kwh)!,
      current_measured_capacity_kwh: parseNumber(values.current_measured_capacity_kwh)!,
      state_of_charge_percent: parseNumber(values.state_of_charge_percent)!,
    },
    consumption: { mixed_kwh_per_100km: parseNumber(values.driving)! },
  };
}
