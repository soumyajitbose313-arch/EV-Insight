/** Fixed wording. Identical for every result; never hidden or conditional. */
export const ESTIMATE_NOTICE =
  'This is an estimate based on the data you supplied. It is not a safety inspection, certification or guarantee of range.';

export function EstimateNotice() {
  return (
    <p data-testid="estimate-notice" className="text-sm text-text">
      {ESTIMATE_NOTICE}
    </p>
  );
}
