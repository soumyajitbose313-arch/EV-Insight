import type { ReactNode } from 'react';

import { PackExplorerSlot } from '@/components/results/PackExplorerSlot';
import { CapacityComparison } from '@/features/results/CapacityComparison';
import { EstimateNotice } from '@/components/results/EstimateNotice';
import {
  HealthBandNotice,
  HealthChip,
  toneAttributes,
  useHealthBand,
} from '@/components/results/HealthBand';
import { ResultNumber } from '@/components/results/ResultNumber';
import { StaggerGroup, StaggerItem } from '@/components/motion/Stagger';
import type { StoredResult } from '@/features/results/ResultsStore';
import { formulaLine, isNumber, resultSentence, warningText } from '@/features/results/format';
import type { QuickAssessmentData } from '@/types/responses';

/** Half-circle gauge. Its fill is a picture of the returned number, which is shown as is. */
function SohGauge({ soh, outOfRange }: { soh: unknown; outOfRange: boolean }) {
  const fill = isNumber(soh) && !outOfRange && soh >= 0 && soh <= 100 ? soh : 0;
  const arc = 'M10 60 A50 50 0 0 1 110 60';

  return (
    <svg aria-hidden="true" viewBox="0 0 120 66" className="w-40 sm:w-48">
      <path d={arc} fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-border" />
      {fill > 0 ? (
        <path
          d={arc}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${fill} 100`}
          className="gauge-arc stroke-tone"
        />
      ) : null}
    </svg>
  );
}

function Figure({
  label,
  value,
  unit,
  hint,
}: {
  label: string;
  value: unknown;
  unit: string;
  hint?: string;
}) {
  return (
    <div className="result-panel p-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 font-mono text-2xl font-bold">
        <ResultNumber value={value} />
        {isNumber(value) ? <span className="ml-1 text-base text-muted">{unit}</span> : null}
      </dd>
      {hint && isNumber(value) ? <dd className="mt-2 text-sm text-muted">{hint}</dd> : null}
    </div>
  );
}

const PROFILES = [
  ['city', 'City'],
  ['highway', 'Highway'],
  ['mixed', 'Mixed'],
] as const;

export function NoticeList({ title, items }: { title: string; items: readonly ReactNode[] }) {
  if (items.length === 0) return null;
  return (
    <div className="result-panel border-l-4 border-l-text p-5">
      <h3 className="text-lg">
        <span aria-hidden="true">⚠ </span>
        {title}
      </h3>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** Every figure comes from the response, unchanged. Nothing is recomputed. */
export function QuickResultView({ result }: { result: StoredResult<QuickAssessmentData> }) {
  const { meta } = result;
  const battery = result.quickInputs?.battery;
  const data = {
    ...result.data,
    ...(battery
      ? {
          original_capacity_kwh: battery.original_capacity_kwh,
          current_measured_capacity_kwh: battery.current_measured_capacity_kwh,
        }
      : {}),
  };
  const packMetrics = [
    { label: 'Calculated SOH', value: data.soh_percent, unit: '%' },
    { label: 'Usable energy', value: data.usable_energy_kwh, unit: 'kWh' },
    {
      label: 'Current charge',
      value: data.state_of_charge_percent ?? battery?.state_of_charge_percent,
      unit: '%',
    },
  ].flatMap(({ label, value, unit }) => (isNumber(value) ? [{ label, value, unit }] : []));
  const band = useHealthBand(data.soh_percent);
  const formula = formulaLine(data);
  const ranges = PROFILES.filter(([key]) => data.range_estimates_km?.[key] !== undefined);
  const warnings = (data.warnings ?? []).map(warningText);

  return (
    <StaggerGroup className="space-y-6">
      <StaggerItem>
        <section
          aria-labelledby="soh-title"
          {...toneAttributes(band)}
          className="result-panel result-panel-main tone-in overflow-hidden border-t-4 border-t-tone p-6 sm:p-8"
        >
          {/* The soft glow in the band colour is the panel's outer shadow (.result-panel-main),
              so text inside always sits on the plain panel colour. */}
          <div className="relative flex flex-wrap items-end gap-x-10 gap-y-6">
            <div className="flex flex-col items-start gap-2">
              <h2 id="soh-title" className="text-base text-muted">
                State of health (SOH)
              </h2>
              <SohGauge soh={data.soh_percent} outOfRange={band === 'check'} />
              <p className="font-mono text-6xl leading-none font-bold text-tone sm:text-7xl">
                <ResultNumber value={data.soh_percent} />
                {isNumber(data.soh_percent) ? <span className="text-4xl">%</span> : null}
              </p>
              {band ? <HealthChip band={band} /> : null}
            </div>
            <div className="min-w-0 flex-1 basis-72 space-y-3">
              {formula ? (
                <p data-testid="formula" className="font-mono text-lg">
                  {formula}
                </p>
              ) : null}
              <p className="text-lg">{resultSentence(data)}</p>
              {data.method ? <p className="text-sm text-muted">Method: {data.method}</p> : null}
            </div>
          </div>
          <div className="relative mt-6 space-y-2 border-t border-border pt-4">
            <EstimateNotice />
            {band ? <HealthBandNotice /> : null}
          </div>
        </section>
      </StaggerItem>

      <StaggerItem>
        <section aria-labelledby="figures-title" className="space-y-3">
          <h2 id="figures-title" className="text-2xl">
            Capacity, energy and range
          </h2>
          <p className="text-sm text-muted">
            Original and measured capacities are inputs. The other figures are estimates calculated
            from them and the supplied charge and consumption.
          </p>
          <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Figure label="Original capacity" value={data.original_capacity_kwh} unit="kWh" />
            <Figure
              label="Measured capacity"
              value={data.current_measured_capacity_kwh}
              unit="kWh"
            />
            <Figure
              label="Estimated remaining capacity"
              value={data.estimated_remaining_capacity_kwh}
              unit="kWh"
              hint="Estimated full-charge capacity available now."
            />
            {data.capacity_loss_percent !== undefined ? (
              <Figure
                label="Capacity loss"
                value={data.capacity_loss_percent}
                unit="%"
                hint="Change compared with the original capacity."
              />
            ) : null}
            <Figure
              label="Entered state of charge"
              value={data.state_of_charge_percent ?? battery?.state_of_charge_percent}
              unit="%"
              hint="Charge level supplied for this calculation."
            />
            <Figure
              label="Usable energy"
              value={data.usable_energy_kwh}
              unit="kWh"
              hint="Estimated energy at the supplied charge level."
            />
            {ranges.map(([key, label]) => (
              <Figure
                key={key}
                label={`Range, ${label.toLowerCase()} driving`}
                value={data.range_estimates_km?.[key]}
                unit="km"
                hint="Estimated distance at the supplied energy consumption."
              />
            ))}
          </dl>
          {ranges.length === 0 ? (
            <p className="text-sm text-muted">No range estimate was returned.</p>
          ) : null}
        </section>
      </StaggerItem>

      <StaggerItem>
        <CapacityComparison
          rated={data.original_capacity_kwh}
          measured={data.current_measured_capacity_kwh}
        />
      </StaggerItem>
      <StaggerItem>
        <PackExplorerSlot
          mode="quick"
          metrics={packMetrics}
          caption="From this capacity-based assessment."
          result={{ ...data, assessment_type: 'quick' }}
          input={{ battery }}
        />
      </StaggerItem>
      <StaggerItem className="space-y-4">
        <NoticeList title="Warnings" items={warnings} />
        <NoticeList title="Limitations" items={data.limitations ?? []} />
        {meta?.request_id ? (
          <p className="text-sm text-muted">
            Request ID: <span className="font-mono">{meta.request_id}</span>
          </p>
        ) : null}
      </StaggerItem>
    </StaggerGroup>
  );
}
