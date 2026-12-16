import { useState } from 'react';

import { NumberForm, type NumberFieldSpec } from '@/components/forms/NumberForm';
import { useQuickAssessment } from '@/features/quick-assessment/hooks/useQuickAssessment';
import {
  EMPTY_VALUES,
  quickFormSchema,
  toPayload,
  type FieldName,
  type QuickFormValues,
} from '@/features/quick-assessment/schemas';
import { useResults } from '@/features/results/ResultsStore';

export const FIELDS: readonly NumberFieldSpec<FieldName>[] = [
  {
    name: 'original_capacity_kwh',
    label: 'Original battery capacity',
    fitLabel: true,
    suffix: 'kWh',
    expected: 'Expected kWh, greater than 0.',
  },
  {
    name: 'current_measured_capacity_kwh',
    label: 'Current measured battery capacity',
    fitLabel: true,
    suffix: 'kWh',
    expected: 'Expected kWh, greater than 0.',
  },
  {
    name: 'state_of_charge_percent',
    label: 'Current state of charge (SOC)',
    fitLabel: true,
    suffix: '%',
    expected: 'Expected %, from 0 to 100.',
  },
  {
    name: 'driving',
    label: 'Energy consumption',
    fitLabel: true,
    suffix: 'kWh/100 km',
    expected: 'Expected kWh/100 km, greater than 0.',
    apiName: 'mixed_kwh_per_100km',
  },
];

export function QuickAssessmentForm() {
  const { getQuickDraft, setQuickDraft } = useResults();
  const { submit, pending, problem, reset } = useQuickAssessment();
  const [initial] = useState(() => getQuickDraft() ?? EMPTY_VALUES);

  return (
    <NumberForm<QuickFormValues>
      name="Quick Assessment"
      fields={FIELDS}
      schema={quickFormSchema}
      initial={initial}
      onDraft={setQuickDraft}
      submit={(values) => submit(toPayload(values))}
      pending={pending}
      problem={problem}
      reset={reset}
      submitLabel="Get result"
      pendingLabel="Sending"
      guideLabel="How to read these numbers"
    />
  );
}
