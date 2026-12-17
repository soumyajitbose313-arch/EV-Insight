import { EstimateNotice } from '@/components/results/EstimateNotice';
import {
  HealthBandNotice,
  HealthChip,
  toneAttributes,
  useHealthBand,
} from '@/components/results/HealthBand';
import { ResultNumber } from '@/components/results/ResultNumber';
import { PackExplorerSlot } from '@/components/results/PackExplorerSlot';
import { StaggerGroup, StaggerItem } from '@/components/motion/Stagger';
import type { StoredResult } from '@/features/results/ResultsStore';
import { isNumber, warningText } from '@/features/results/format';
import type { AdvancedPredictionData } from '@/types/responses';

export function ExperimentalNotice() {
  return (
    <div
      role="note"
      className="result-panel result-panel-main border-l-4 border-l-accent p-5 sm:p-6"
    >
      <p className="tag mb-2 text-accent-strong">Experimental</p>
      <p className="text-lg font-bold">
        Trained on synthetic data. Not validated on real vehicles.
      </p>
      <p className="mt-1 text-muted">
        These predictions come from a model trained on synthetic battery pack records. They are not
        a diagnosis of a real EV battery.
      </p>
    </div>
  );
}

/** The one returned prediction, unchanged, with the model's details and every warning. */
export function AdvancedResultView({ result }: { result: StoredResult<AdvancedPredictionData> }) {
  const { data, meta } = result;
  const soh = data.predicted_soh_percent;
  const predicted = isNumber(soh);
  const healthBand = useHealthBand(soh);
  // No number, no colour: a missing prediction is an empty state, not a low one.
  const band = predicted ? healthBand : null;
  const warnings = data.warnings ?? [];

  return (
    <StaggerGroup>
      <StaggerItem>
        <section
          aria-labelledby="prediction-title"
          data-testid="prediction-panel"
          {...toneAttributes(band)}
          className="result-panel result-panel-main tone-in space-y-6 border-t-4 border-t-tone p-6 sm:p-8"
        >
          <div className="space-y-2">
            <h2 id="prediction-title" className="text-base text-muted">
              Predicted state of health (SOH)
            </h2>
            <p className="text-lg font-bold">
              Experimental synthetic-pack SOH inference, not a real-vehicle diagnosis
            </p>
          </div>

          {predicted ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <p className="font-mono text-6xl leading-none font-bold text-tone sm:text-7xl">
                <ResultNumber value={soh} />
                <span className="text-4xl">%</span>
              </p>
              <span className="flex flex-wrap items-center gap-2">
                {band ? <HealthChip band={band} /> : null}
                <span className="tag text-accent-strong">Experimental</span>
              </span>
            </div>
          ) : (
            <p>No prediction was returned.</p>
          )}

          <dl className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ['Model name', data.model_name],
                ['Model version', data.model_version],
                ['Prediction scope', data.prediction_scope],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="mt-1 font-mono font-bold break-words">
                  {value ?? <span className="font-sans font-normal text-muted">Not returned</span>}
                </dd>
              </div>
            ))}
          </dl>

          {data.limitation ? <p className="text-sm text-muted">{data.limitation}</p> : null}

          {warnings.length > 0 ? (
            <div>
              <h3 className="text-lg">
                <span aria-hidden="true">⚠ </span>Warnings
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {warnings.map((warning, index) => (
                  <li key={index} className="break-words">
                    {typeof warning !== 'string' && warning.code && warning.message ? (
                      <>
                        <span className="font-mono text-sm font-bold break-all">
                          {warning.code}
                        </span>
                        : {warning.message}
                      </>
                    ) : (
                      warningText(warning)
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {meta?.request_id ? (
            <p className="text-sm text-muted">
              Request ID: <span className="font-mono break-all">{meta.request_id}</span>
            </p>
          ) : null}

          <div className="space-y-2 border-t border-border pt-4">
            <EstimateNotice />
            {band ? <HealthBandNotice /> : null}
          </div>
        </section>
      </StaggerItem>
      {predicted ? (
        <StaggerItem>
          <PackExplorerSlot
            mode="advanced"
            caption="Experimental model prediction for this observation. Capacity and range require additional verified inputs."
            metrics={[{ label: 'Predicted SOH', value: soh!, unit: '%' }]}
            result={{ ...data, assessment_type: 'advanced_ml' }}
          />
        </StaggerItem>
      ) : null}
    </StaggerGroup>
  );
}
