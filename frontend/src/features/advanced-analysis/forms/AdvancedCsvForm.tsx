import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import {
  CSV_TEMPLATE,
  MAX_CSV_BYTES,
  csvColumns,
  prepareCsv,
  type PreparedCsv,
} from '@/features/advanced-analysis/csv';
import { useResults } from '@/features/results/ResultsStore';
import { useAssessmentRequest } from '@/hooks/useAssessmentRequest';
import { requestCsvPrediction } from '@/services/advancedAnalysisApi';
import { UnexpectedResponseError, type ApiProblem } from '@/services/apiError';

function uploadError(problem: ApiProblem, prepared: PreparedCsv | null) {
  if (problem.kind === 'network') return 'Could not reach FastAPI. Try again.';
  if (problem.kind === 'unexpected')
    return 'The model response could not be matched to the uploaded rows.';
  if (problem.kind !== 'http') return null;
  if (problem.code === 'ML_MODEL_UNAVAILABLE')
    return 'Advanced Analysis is unavailable right now. Quick Assessment remains available.';
  const detail = problem.details[0];
  const rowField = detail?.field?.match(/^file\.rows\.(\d+)\.(.+)$/);
  if (rowField && prepared) {
    const row = prepared.rows[Number(rowField[1]) - 1];
    const label = csvColumns.find(({ key }) => key === rowField[2])?.label ?? rowField[2];
    if (row) return `CSV line ${row.line}, ${label}: ${detail?.issue ?? 'check this value.'}`;
  }
  if (problem.status === 413)
    return 'The upload exceeds the server size limit. Choose a smaller CSV.';
  if (problem.code === 'CSV_ROW_LIMIT_EXCEEDED') return 'Upload at most 5,000 data rows.';
  if (problem.status === 422)
    return 'The server rejected the CSV values. Review the file and its units.';
  return 'FastAPI could not analyse this CSV. Try again.';
}

function FilePreview({ prepared }: { prepared: PreparedCsv }) {
  return (
    <section className="space-y-3" aria-label="CSV preview">
      <p className="font-medium">
        {prepared.rows.length} {prepared.rows.length === 1 ? 'observation' : 'observations'} · first{' '}
        {Math.min(5, prepared.rows.length)} shown
      </p>
      <p className="break-words text-sm text-muted">
        Recognized columns: {prepared.mappedHeaders.join(', ')}
      </p>
      {prepared.ignoredHeaders.length > 0 ? (
        <p className="break-words text-sm text-muted">
          Other columns are skipped: {prepared.ignoredHeaders.join(', ')}
        </p>
      ) : null}
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-max text-left text-sm">
          <thead>
            <tr>
              <th scope="col" className="p-3">
                CSV line
              </th>
              <th scope="col" className="p-3">
                Battery label
              </th>
              {csvColumns.map(({ key, label, unit }) => (
                <th scope="col" key={key} className="p-3">
                  {label} ({unit})
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {prepared.rows.slice(0, 5).map((row) => (
              <tr key={row.line} className="border-t border-border">
                <th scope="row" className="p-3">
                  {row.line}
                </th>
                <td className="p-3">{row.batteryLabel || '—'}</td>
                {csvColumns.map(({ key }) => (
                  <td key={key} className="p-3 font-mono">
                    {row.features[key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function AdvancedCsvForm() {
  const [prepared, setPrepared] = useState<PreparedCsv | null>(null);
  const [validation, setValidation] = useState('');
  const [reading, setReading] = useState(false);
  const activeReader = useRef<FileReader | null>(null);
  const { setBatch } = useResults();
  const navigate = useNavigate();
  useEffect(() => () => activeReader.current?.abort(), []);
  const { submit, pending, problem, reset } = useAssessmentRequest(
    async (input: PreparedCsv, signal) => {
      const result = await requestCsvPrediction(
        new File([input.canonical], input.fileName, { type: 'text/csv' }),
        signal,
      );
      if (
        result.data.row_count !== input.rows.length ||
        result.data.predictions.some((row, index) => row.row_number !== index + 1)
      ) {
        throw new UnexpectedResponseError(result.meta?.request_id);
      }
      return { fileName: input.fileName, rows: input.rows, prediction: result.data };
    },
    (run) => {
      setBatch(run);
      void navigate('/dashboard/results?tab=advanced');
    },
  );
  const error = validation || (problem && uploadError(problem, prepared));

  function chooseFile(file: File | undefined) {
    activeReader.current?.abort();
    reset();
    setPrepared(null);
    setValidation('');
    setReading(false);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv') || file.size === 0) {
      setValidation('Choose a nonempty CSV file.');
      return;
    }
    if (file.size > MAX_CSV_BYTES) {
      setValidation('Choose a CSV smaller than 5 MiB.');
      return;
    }
    const reader = new FileReader();
    activeReader.current = reader;
    setReading(true);
    reader.onload = () => {
      try {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(reader.result as ArrayBuffer);
        setPrepared(prepareCsv(text, file.name));
      } catch (issue) {
        setValidation(
          issue instanceof TypeError
            ? 'Save the file as UTF-8 CSV and try again.'
            : issue instanceof Error
              ? issue.message
              : 'The file could not be read.',
        );
      } finally {
        setReading(false);
      }
    };
    reader.onerror = () => {
      setValidation('The file could not be read. Try selecting it again.');
      setReading(false);
    };
    reader.readAsArrayBuffer(file);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (prepared && !pending) void submit(prepared);
    else if (!reading) setValidation('Choose a valid CSV file first.');
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]">
      <GlassCard className="min-w-0 space-y-5 p-5 sm:p-8">
        <form className="space-y-5" aria-label="CSV batch prediction" onSubmit={onSubmit}>
          <h2 className="text-2xl font-bold">Upload battery observations</h2>
          <p id="csv-help" className="text-sm text-muted">
            Use one row per battery observation. Upload a UTF-8 CSV with up to 5,000 data rows and
            under 5 MiB. If the file contains several batteries, enter a battery label for each row.
          </p>
          <a
            className="link inline-flex min-h-11 items-center font-bold"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`}
            download="ev-insight-observations.csv"
          >
            Download CSV template
          </a>
          <label className="grid gap-2 font-medium">
            CSV file
            <input
              type="file"
              accept=".csv,text/csv"
              aria-describedby="csv-help"
              disabled={pending}
              className="block min-w-0 rounded-xl border border-border bg-surface p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:text-text"
              onChange={(event) => chooseFile(event.currentTarget.files?.[0])}
            />
          </label>
          {reading ? <p role="status">Reading the CSV…</p> : null}
          {prepared ? <FilePreview prepared={prepared} /> : null}
          {error ? (
            <div role="alert" className="rounded-xl border border-border p-4">
              <p>{error}</p>
              {problem && 'requestId' in problem && problem.requestId ? (
                <p className="mt-2 text-sm text-muted">Request ID: {problem.requestId}</p>
              ) : null}
            </div>
          ) : null}
          <Button type="submit" disabled={pending || reading} aria-busy={pending}>
            {pending ? 'Analysing CSV…' : 'Run analysis'}
          </Button>
        </form>
      </GlassCard>
      <GlassCard className="min-w-0 space-y-3 p-5">
        <h2 className="text-xl font-bold">What to include</h2>
        <p className="text-sm text-muted">
          Look for these measurements in a battery-management or charging export. The header can use
          the template names or the labels below. Keep every value in the unit shown.
        </p>
        <dl className="space-y-3">
          {csvColumns.map(({ key, label, unit, guide }) => (
            <div key={key} className="border-t border-border pt-2">
              <dt className="font-medium">
                {label} <span className="text-sm text-muted">({unit})</span>
              </dt>
              <dd className="text-sm text-muted">{guide}</dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-border pt-3 text-sm">
          Experimental SOH estimates from synthetic training data. Correct units improve input
          consistency. The model has no real-vehicle validation.
        </p>
      </GlassCard>
    </div>
  );
}
