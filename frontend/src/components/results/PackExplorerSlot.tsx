/**
 * Reserved for a later interactive battery view. NOT USED YET: the slot takes
 * no props and draws nothing. There is no 3D library, model or part highlighting.
 */
export interface PackExplorerProps {
  /**
   * SOH percentage exactly as the backend returned it, used to show how full the
   * pack drawing is. The view must not clamp or round it; values outside 0 to 100
   * need the "check the measurement" state.
   */
  fillPercent?: number;
  /** Ids of pack parts to emphasise (for example "cells", "bms"). Only parts the response names. */
  highlightedParts?: readonly string[];
  /** Plain-text notes per part id, from the response. Never generated in the browser. */
  partNotes?: Readonly<Record<string, string>>;
}

export function PackExplorerSlot() {
  return (
    <section aria-labelledby="pack-slot-title" className="space-y-4">
      <h2 id="pack-slot-title" className="text-2xl">
        Pack explorer
      </h2>
      <div className="result-panel flex min-h-40 items-center justify-center border-dashed p-6 text-center">
        <p className="text-muted">Reserved for an interactive battery view</p>
      </div>
    </section>
  );
}
