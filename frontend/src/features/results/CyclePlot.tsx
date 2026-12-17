import { useEffect, useMemo, useRef, useState } from 'react';

import { formatValue } from '@/features/results/format';

export type CyclePoint = { id: number; cycle_count: number; predicted_soh_percent: number };

const tick = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const margin = 13;

export function CyclePlot({
  points,
  selected,
  connected = false,
  scenario = false,
}: {
  points: readonly CyclePoint[];
  selected?: number;
  connected?: boolean;
  scenario?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [hovered, setHovered] = useState<CyclePoint | null>(null);
  const domains = useMemo(() => {
    const x = points.map((point) => point.cycle_count);
    const y = points.map((point) => point.predicted_soh_percent);
    const xMin = Math.min(...x);
    const yMin = Math.min(...y);
    return {
      xMin,
      xMax: Math.max(Math.max(...x), xMin + 1),
      yMin: yMin - 1,
      yMax: Math.max(...y) + 1,
    };
  }, [points]);

  function place(point: CyclePoint, width: number, height: number) {
    const { xMin, xMax, yMin, yMax } = domains;
    return [
      margin + ((point.cycle_count - xMin) / (xMax - xMin)) * (width - margin * 2),
      height -
        margin -
        ((point.predicted_soh_percent - yMin) / (yMax - yMin)) * (height - margin * 2),
    ] as const;
  }

  useEffect(() => {
    const element = canvas.current;
    if (!element || typeof CanvasRenderingContext2D === 'undefined') return;
    const ctx = element.getContext('2d');
    if (!ctx) return;

    function paint() {
      if (!element || !ctx) return;
      const { width, height } = element.getBoundingClientRect();
      if (width <= margin * 2 || height <= margin * 2) return;
      const ratio = window.devicePixelRatio || 1;
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const color = getComputedStyle(element).color;
      const { xMin, xMax, yMin, yMax } = domains;
      const xy = (point: CyclePoint) =>
        [
          margin + ((point.cycle_count - xMin) / (xMax - xMin)) * (width - margin * 2),
          height -
            margin -
            ((point.predicted_soh_percent - yMin) / (yMax - yMin)) * (height - margin * 2),
        ] as const;

      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      for (let index = 0; index <= 4; index++) {
        const y = margin + (index * (height - margin * 2)) / 4;
        ctx.moveTo(margin, y);
        ctx.lineTo(width - margin, y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (connected) {
        const sorted = [...points].sort((first, second) => first.cycle_count - second.cycle_count);
        ctx.lineWidth = 2;
        if (scenario) ctx.setLineDash([6, 5]);
        ctx.beginPath();
        sorted.forEach((point, index) => {
          const [x, y] = xy(point);
          if (index === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = color;
      for (const point of points) {
        const [x, y] = xy(point);
        ctx.globalAlpha = point.id === selected ? 1 : 0.65;
        ctx.beginPath();
        ctx.arc(x, y, point.id === selected ? 6 : points.length > 200 ? 2.4 : 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      const point = points.find((item) => item.id === selected);
      if (point) {
        const [x, y] = xy(point);
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const observer = new ResizeObserver(paint);
    observer.observe(element);
    paint();
    return () => observer.disconnect();
  }, [connected, domains, points, scenario, selected]);

  if (!points.length) return null;
  const visiblePoint = hovered ?? points.find((point) => point.id === selected) ?? points[0];
  return (
    <div className="space-y-2">
      <p className="text-sm font-bold text-muted">Predicted SOH (%)</p>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
        <div
          aria-hidden="true"
          className="flex flex-col justify-between py-3 font-mono text-xs text-muted"
        >
          <span>{tick.format(domains.yMax)}</span>
          <span>{tick.format((domains.yMax + domains.yMin) / 2)}</span>
          <span>{tick.format(domains.yMin)}</span>
        </div>
        <canvas
          ref={canvas}
          role="img"
          aria-label={
            scenario ? 'Scenario SOH by cycle count' : 'Uploaded observations, SOH by cycle count'
          }
          className="h-48 w-full rounded-xl border border-border bg-surface text-accent-strong sm:h-64"
          onPointerLeave={() => setHovered(null)}
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            let closest: CyclePoint | null = null;
            let distance = 13 ** 2;
            for (const point of points) {
              const [px, py] = place(point, rect.width, rect.height);
              const next = (x - px) ** 2 + (y - py) ** 2;
              if (next < distance) {
                distance = next;
                closest = point;
              }
            }
            setHovered(closest);
          }}
        />
      </div>
      <div className="flex justify-between gap-2 font-mono text-xs text-muted" aria-hidden="true">
        <span>{tick.format(domains.xMin)}</span>
        <span>Cycle count</span>
        <span>{tick.format(domains.xMax)}</span>
      </div>
      {visiblePoint ? (
        <p className="text-sm text-muted">
          {!scenario ? `CSV line ${visiblePoint.id} · ` : ''}
          {formatValue(visiblePoint.cycle_count)} cycles ·{' '}
          {formatValue(visiblePoint.predicted_soh_percent)}% SOH
        </p>
      ) : null}
    </div>
  );
}
