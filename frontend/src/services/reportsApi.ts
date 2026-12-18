import { sessionRequest } from '@/services/privateApi';
import type { AdvancedPredictionRequest, QuickAssessmentPayload } from '@/types/requests';
import type { AdvancedPredictionData, QuickAssessmentData } from '@/types/responses';

export type ReportKind = 'quick' | 'advanced';
export type ReportSummary = {
  id: string;
  kind: ReportKind;
  created_at: string;
  soh_percent: number;
};
export type SavedReport =
  | {
      id: string;
      kind: 'quick';
      created_at: string;
      inputs?: QuickAssessmentPayload;
      result: QuickAssessmentData;
    }
  | { id: string; kind: 'advanced'; created_at: string; result: AdvancedPredictionData };

type SaveInputs = QuickAssessmentPayload | AdvancedPredictionRequest;

export async function saveReport<T>(
  kind: ReportKind,
  payload: SaveInputs,
  key: string,
  signal?: AbortSignal,
) {
  const response = await sessionRequest<{
    result: T;
    report_id: string | null;
    save_status: 'saved' | 'failed';
  }>(`/reports/${kind}`, {
    method: 'POST',
    data: payload,
    headers: { 'Idempotency-Key': key },
    ...(signal ? { signal } : {}),
    timeout: 60_000,
  });
  const { result, report_id, save_status } = response.data;
  return { data: result, meta: response.meta, reportId: report_id, saveStatus: save_status };
}

export async function listReports(kind: ReportKind, offset: number, signal: AbortSignal) {
  const { data } = await sessionRequest<{ reports: ReportSummary[]; next_offset: number | null }>(
    '/reports',
    { params: { kind, offset }, signal },
  );
  return data;
}

export async function getReport(id: string, signal: AbortSignal) {
  const { data } = await sessionRequest<{ report: SavedReport }>(
    `/reports/${encodeURIComponent(id)}`,
    { signal },
  );
  return data.report;
}

export async function deleteReport(id: string) {
  await sessionRequest(`/reports/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
