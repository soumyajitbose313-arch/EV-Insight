import { useQuery } from '@tanstack/react-query';

import { getHealth, getReadiness } from '@/services/healthApi';

/** null means unknown: a failed check is not proof that something is down. */
const toAvailability = (value: string | undefined) => {
  if (value === 'available') return true;
  if (value === 'unavailable') return false;
  return null;
};

/** Checks once on load, then only when asked. Never blocks Quick Assessment. */
export function useApiHealth() {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth, staleTime: 60_000 });
  const readiness = useQuery({
    queryKey: ['health', 'ready'],
    queryFn: getReadiness,
    staleTime: 60_000,
  });

  return {
    status: health.isSuccess && !health.isError ? ('online' as const) : ('unknown' as const),
    quickAvailable: readiness.isSuccess ? toAvailability(readiness.data.quick_assessment) : null,
    mlAvailable: readiness.isSuccess ? toAvailability(readiness.data.ml_analysis) : null,
    reason: readiness.data?.ml_reason,
    loading: health.isFetching || readiness.isFetching,
    error: health.error ?? readiness.error,
    refetch: () => {
      void health.refetch();
      void readiness.refetch();
    },
  };
}
