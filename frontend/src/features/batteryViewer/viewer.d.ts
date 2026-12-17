export type BatteryViewer = {
  setResult: (result: unknown, context?: Record<string, unknown>) => void;
  dispose: () => void;
};

export function mountBatteryViewer(
  container: HTMLElement,
  options?: { result?: unknown; context?: Record<string, unknown>; autoRotate?: boolean },
): BatteryViewer;
