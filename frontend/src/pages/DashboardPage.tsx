import { Link } from 'react-router';

import { StaggerGroup, StaggerItem } from '@/components/motion/Stagger';
import { EstimateNotice } from '@/components/results/EstimateNotice';
import {
  HealthBandNotice,
  HealthChip,
  toneAttributes,
  useHealthBand,
} from '@/components/results/HealthBand';
import { ResultNumber } from '@/components/results/ResultNumber';
import { GlassCard } from '@/components/ui/GlassCard';
import { ArrowIcon } from '@/components/ui/Icon';
import { AuthNotice } from '@/features/auth/AuthNotice';
import { isNumber } from '@/features/results/format';
import { useResults } from '@/features/results/ResultsStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const ENTRIES = [
  {
    to: '/quick-assessment',
    title: 'Quick Assessment',
    tag: 'Primary',
    text: 'Enter a measured capacity and get a capacity-based estimate of SOH, usable energy and range.',
  },
  {
    to: '/advanced-analysis',
    title: 'Advanced Analysis',
    tag: 'Experimental',
    text: 'Upload a CSV of pack observations for row-by-row SOH predictions. The model is trained on synthetic data and is not validated on real vehicles.',
  },
] as const;

function LatestQuick() {
  const { quick } = useResults();
  const soh = quick?.data.soh_percent;
  const band = useHealthBand(soh);

  if (!quick) {
    return (
      <p className="text-muted">No result yet in this tab. Open Results to see saved reports.</p>
    );
  }

  return (
    <div {...toneAttributes(band)} className="tone-in space-y-3">
      <p className="font-mono text-5xl font-bold text-tone">
        <ResultNumber value={soh} />
        {isNumber(soh) ? '%' : null}
      </p>
      <p className="text-sm text-muted">State of health, as returned</p>
      {band ? <HealthChip band={band} /> : null}
      <EstimateNotice />
      {band ? <HealthBandNotice /> : null}
    </div>
  );
}

function LatestAdvanced() {
  const { advanced, batch } = useResults();
  const prediction = batch?.prediction ?? advanced?.data;

  if (!prediction) {
    return (
      <p className="text-muted">No result yet in this tab. Open Results to see saved reports.</p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="tag text-accent-strong">Experimental, synthetic data</p>
      <p>
        Model:{' '}
        <span className="font-mono font-bold">{prediction.model_name ?? 'Not returned'}</span>
      </p>
      <p>
        Version:{' '}
        <span className="font-mono font-bold">{prediction.model_version ?? 'Not returned'}</span>
      </p>
      <EstimateNotice />
    </div>
  );
}

export function DashboardPage() {
  useDocumentTitle(
    'Dashboard',
    'Start a Quick Assessment or an Advanced Analysis, and see the latest results.',
  );

  return (
    <div className="shell space-y-10 py-10 sm:py-14">
      <StaggerGroup className="space-y-10">
        <StaggerItem className="space-y-4">
          <AuthNotice />
          <p className="eyebrow">Dashboard</p>
          <h1 className="text-title">Choose how to start.</h1>
        </StaggerItem>

        <ul className="grid gap-5 lg:grid-cols-2">
          {ENTRIES.map((entry) => (
            <li key={entry.to}>
              <StaggerItem className="h-full">
                <GlassCard className="h-full">
                  <Link to={entry.to} className="flex h-full min-h-72 flex-col p-7 sm:p-10">
                    <span className="tag self-start text-accent-strong">{entry.tag}</span>
                    <h2 className="mt-auto pt-10 text-3xl sm:text-5xl">{entry.title}</h2>
                    <p className="mt-4 max-w-lg text-lg">{entry.text}</p>
                    <span className="mt-6 text-accent-strong">
                      <ArrowIcon />
                    </span>
                  </Link>
                </GlassCard>
              </StaggerItem>
            </li>
          ))}
        </ul>

        <StaggerItem>
          <section aria-labelledby="latest-title" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 id="latest-title" className="text-2xl">
                Latest results
              </h2>
              <Link
                to="/dashboard/results"
                className="link inline-flex min-h-11 items-center font-bold"
              >
                Open results
              </Link>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <GlassCard className="space-y-4 p-6">
                <h3 className="text-xl">Quick Assessment</h3>
                <LatestQuick />
              </GlassCard>
              <GlassCard className="space-y-4 p-6">
                <h3 className="text-xl">Advanced Analysis</h3>
                <LatestAdvanced />
              </GlassCard>
            </div>
          </section>
        </StaggerItem>
      </StaggerGroup>
    </div>
  );
}
