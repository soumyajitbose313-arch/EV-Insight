import { useEffect, useId, useRef, useState } from 'react';

import type { BatteryViewer } from '@/features/batteryViewer/viewer.js';
import '@/features/batteryViewer/viewer.css';

export type PackExplorerProps = {
  mode: 'quick' | 'advanced';
  metrics: readonly { label: string; value: number; unit: string }[];
  caption: string;
  selectedLine?: number;
  rowNumber?: number;
  ratedCapacityKwh?: number;
  selectedSoh?: number;
  warnings?: readonly string[];
  result?: Record<string, unknown>;
  input?: Record<string, unknown>;
};

export function PackExplorerSlot({ mode, metrics, caption, selectedLine, rowNumber, ratedCapacityKwh, selectedSoh, warnings, result, input }: PackExplorerProps) {
  const title = useId();
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<BatteryViewer | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const ready = loadState === 'ready';
  const hasResult = Boolean(result);
  const firstResult = useRef({ result, input, rowNumber, ratedCapacityKwh, selectedSoh });
  useEffect(() => {
    firstResult.current = { result, input, rowNumber, ratedCapacityKwh, selectedSoh };
  }, [result, input, rowNumber, ratedCapacityKwh, selectedSoh]);

  useEffect(() => {
    if (!hasResult || !host.current) return;
    let cancelled = false;
    import('@/features/batteryViewer/viewer.js').then(({ mountBatteryViewer }) => {
      if (cancelled || !host.current) return;
      const initial = firstResult.current;
      viewer.current = mountBatteryViewer(host.current, { result: initial.result, context: { input: initial.input, rowNumber: initial.rowNumber, ratedCapacityKwh: initial.ratedCapacityKwh, selectedSoh: initial.selectedSoh } });
      setLoadState('ready');
    }).catch(() => {
      if (!cancelled) setLoadState('failed');
    });
    return () => {
      cancelled = true;
      viewer.current?.dispose();
      viewer.current = null;
      setLoadState('loading');
    };
  }, [hasResult]);

  useEffect(() => {
    if (result) viewer.current?.setResult(result, { input, rowNumber, ratedCapacityKwh, selectedSoh });
  }, [result, input, rowNumber, ratedCapacityKwh, selectedSoh, ready]);

  return (
    <section aria-labelledby={title} className="space-y-3">
      <div>
        <h2 id={title} className="text-2xl font-bold">3D battery view</h2>
        <p className="mt-1 text-sm text-muted">{caption} Select a result beside the model to see what it means.</p>
      </div>
      <div ref={host} />
      {!ready && (
        <div className="result-panel p-5" role="status">
          <p className="font-bold">{mode === 'quick' ? 'Quick Assessment' : 'Advanced Analysis'}{selectedLine === undefined ? '' : ` · CSV line ${selectedLine}`}</p>
          <p className="text-sm text-muted">
            {loadState === 'failed'
              ? 'The 3D battery could not load.'
              : result ? 'Loading the 3D battery…' : 'The 3D view needs a result.'}
          </p>
          <dl className="mt-3 flex flex-wrap gap-4 text-sm">
            {metrics.map(({ label, value, unit }) => <div key={label}><dt>{label}</dt><dd className="font-mono font-bold">{value}{unit === '%' ? '%' : ` ${unit}`}</dd></div>)}
          </dl>
          {warnings?.map((warning, index) => <p key={index}>{warning}</p>)}
        </div>
      )}
    </section>
  );
}
