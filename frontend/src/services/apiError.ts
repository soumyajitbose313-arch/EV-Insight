import axios from 'axios';
import { z } from 'zod';

export type ProblemDetail = {
  field?: string;
  issue?: string;
  message?: string;
};

/** What went wrong with a request, reduced to what the interface may show. */
export type ApiProblem =
  | { kind: 'network' }
  | { kind: 'canceled' }
  | { kind: 'unexpected'; requestId?: string }
  | { kind: 'http'; status: number; code?: string; details: ProblemDetail[]; requestId?: string };

/** A 2xx answer that is not the PRD's success envelope. */
export class UnexpectedResponseError extends Error {
  constructor(readonly requestId?: string) {
    super('Unexpected response.');
  }
}

/**
 * Backend text that is short enough and plain enough to show. Anything long, on
 * several lines or shaped like a trace or a file path is dropped.
 */
export function safeText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  if (text === '' || text.length > 200) return undefined;
  if (/[\r\n<>\\]|traceback|exception|\bFile "|\/[\w.-]+\/|\.py\b/i.test(text)) return undefined;
  return text;
}

const object = z.record(z.string(), z.unknown());

function parseDetail(value: unknown): ProblemDetail[] {
  const parsed = object.safeParse(value);
  if (!parsed.success) return [];
  const raw = parsed.data;
  const field = safeText(raw.field);
  const issue = safeText(raw.issue);
  const message = safeText(raw.message);
  return [
    {
      ...(field ? { field } : {}),
      ...(issue ? { issue } : {}),
      ...(message ? { message } : {}),
    },
  ];
}

function requestIdOf(body: Record<string, unknown>): { requestId?: string } {
  const meta = object.safeParse(body.meta);
  const id = meta.success ? safeText(meta.data.request_id) : undefined;
  return id ? { requestId: id } : {};
}

/** Never returns the error object itself: an Axios error carries the request body. */
export function normalizeApiError(error: unknown): ApiProblem {
  if (axios.isCancel(error)) return { kind: 'canceled' };
  if (error instanceof UnexpectedResponseError) {
    return { kind: 'unexpected', ...(error.requestId ? { requestId: error.requestId } : {}) };
  }
  if (axios.isAxiosError(error) && error.response) {
    const body = object.safeParse(error.response.data);
    const envelope = body.success ? body.data : {};
    const failure = object.safeParse(envelope.error);
    const code = failure.success ? safeText(failure.data.code) : undefined;
    const details = failure.success ? failure.data.details : undefined;
    return {
      kind: 'http',
      status: error.response.status,
      ...(code ? { code } : {}),
      details: Array.isArray(details) ? details.flatMap(parseDetail) : [],
      ...requestIdOf(envelope),
    };
  }
  // No answer at all: offline, refused, blocked, timed out, or no address configured.
  return { kind: 'network' };
}

export function friendlyApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = safeText(error.response?.data?.error?.message);
    if (message) return message;
  }
  return 'Could not complete the request. Check your connection and try again.';
}
