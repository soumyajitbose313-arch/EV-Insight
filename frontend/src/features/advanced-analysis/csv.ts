import type { AdvancedPredictionRequest } from '@/types/requests';
import type { CsvPredictionData } from '@/types/responses';

type Field = keyof AdvancedPredictionRequest;
export const csvColumns = [
  {
    key: 'cycle_count',
    label: 'Cycle count',
    unit: 'cycles',
    guide: 'Total equivalent full cycles. Enter a whole number of 0 or more.',
  },
  {
    key: 'pack_capacity_kwh',
    label: 'Pack capacity',
    unit: 'kWh',
    guide: 'Rated energy capacity of the pack. Enter a number greater than 0.',
  },
  {
    key: 'avg_charging_power_kw',
    label: 'Average charging power',
    unit: 'kW',
    guide: 'Mean charging power over the recorded interval. Enter 0 or more.',
  },
  {
    key: 'fast_charge_ratio',
    label: 'Fast charge ratio',
    unit: 'fraction',
    guide: 'Share of charging that was fast charging. Enter 0 to 1, for example 0.25 for 25%.',
  },
  {
    key: 'avg_depth_of_discharge_pct',
    label: 'Average depth of discharge',
    unit: '%',
    guide: 'Average share of capacity used per discharge. Enter 0 to 100.',
  },
  {
    key: 'avg_ambient_temp_c',
    label: 'Average ambient temperature',
    unit: '°C',
    guide: 'Mean surrounding temperature. Keep the original sign.',
  },
  {
    key: 'voltage_avg_v',
    label: 'Average pack voltage',
    unit: 'V',
    guide: 'Mean pack voltage from the measurement period. Enter a number greater than 0.',
  },
  {
    key: 'current_avg_a',
    label: 'Average pack current',
    unit: 'A',
    guide: 'Mean pack current from the same period. Keep the source sign.',
  },
] as const satisfies readonly { key: Field; label: string; unit: string; guide: string }[];

export const CSV_HEADER = csvColumns.map(({ key }) => key).join(',');
export const CSV_TEMPLATE = CSV_HEADER + ',battery_label\r\n';
export const MAX_CSV_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

export type CsvObservation = {
  line: number;
  batteryLabel: string;
  features: AdvancedPredictionRequest;
};
export type PreparedCsv = {
  fileName: string;
  canonical: string;
  rows: CsvObservation[];
  mappedHeaders: string[];
  ignoredHeaders: string[];
};
export type CsvRun = Pick<PreparedCsv, 'fileName' | 'rows'> & { prediction: CsvPredictionData };

type Record = { line: number; values: string[] };

function records(text: string): Record[] {
  const parsed: Record[] = [];
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  let line = 1;
  let start = line;
  let values: string[] = [];
  let field = '';
  let state: 'plain' | 'quoted' | 'closed' = 'plain';

  for (let i = 0; i < source.length; i++) {
    const char = source.charAt(i);
    if (state === 'quoted') {
      if (char === '"' && source.charAt(i + 1) === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        state = 'closed';
      } else {
        field += char;
        if (char === '\n') line++;
      }
      continue;
    }

    if (char === ',' || char === '\n') {
      values.push(field);
      field = '';
      state = 'plain';
      if (char === '\n') {
        if (values.length > 1 || values[0]?.trim()) parsed.push({ line: start, values });
        if (parsed.length > MAX_ROWS + 1) throw new Error('Upload at most 5,000 data rows.');
        values = [];
        start = ++line;
      }
    } else if (char === '"' && state === 'plain' && !field) {
      state = 'quoted';
    } else if (char === '"' || state === 'closed') {
      throw new Error(`CSV line ${line} has an invalid quoted field.`);
    } else {
      field += char;
    }
  }

  if (state === 'quoted') throw new Error(`CSV line ${start} has a quote that was not closed.`);
  if (field || values.length) {
    values.push(field);
    if (values.length > 1 || values[0]?.trim()) parsed.push({ line: start, values });
  }
  return parsed;
}

const normalized = (header: string) => header.trim().toLowerCase();
const aliases = new Map<string, Field | 'battery_label'>([
  ['battery_label', 'battery_label'],
  ['battery label', 'battery_label'],
]);
for (const { key, label, unit } of csvColumns) {
  for (const header of [key, label, `${label} (${unit})`]) aliases.set(normalized(header), key);
}

export function prepareCsv(text: string, fileName: string): PreparedCsv {
  const [header, ...data] = records(text);
  if (!header || !data.length)
    throw new Error('Add a header and at least one battery observation.');
  if (data.length > MAX_ROWS) throw new Error('Upload at most 5,000 data rows.');

  const columns = new Map<Field | 'battery_label', number>();
  const ignoredHeaders: string[] = [];
  header.values.forEach((raw, index) => {
    const name = aliases.get(normalized(raw));
    if (!name) {
      ignoredHeaders.push(raw.trim() || `Column ${index + 1}`);
      return;
    }
    if (columns.has(name)) throw new Error(`The header has more than one column for ${name}.`);
    columns.set(name, index);
  });
  const missing = csvColumns.filter(({ key }) => !columns.has(key)).map(({ label }) => label);
  if (missing.length) throw new Error(`Missing required columns: ${missing.join(', ')}.`);

  const canonical: string[] = [CSV_HEADER];
  const rows = data.map(({ line, values }) => {
    if (values.length !== header.values.length) {
      throw new Error(
        `CSV line ${line} has ${values.length} cells. The header has ${header.values.length}.`,
      );
    }
    const numbers = csvColumns.map(({ key, label }) => {
      const value = (values[columns.get(key)!] ?? '').trim();
      if (!decimal.test(value) || !Number.isFinite(Number(value))) {
        throw new Error(
          `CSV line ${line}, ${label}: enter a finite number in the documented unit.`,
        );
      }
      return value;
    });
    const batteryLabel = (values[columns.get('battery_label') ?? -1] ?? '').trim();
    if (batteryLabel.length > 80)
      throw new Error(`CSV line ${line}: keep the battery label under 81 characters.`);
    canonical.push(numbers.join(','));
    return {
      line,
      batteryLabel,
      features: Object.fromEntries(
        csvColumns.map(({ key }, i) => [key, Number(numbers[i])]),
      ) as AdvancedPredictionRequest,
    };
  });
  return {
    fileName,
    rows,
    ignoredHeaders,
    canonical: canonical.join('\r\n') + '\r\n',
    mappedHeaders: csvColumns.map(({ key }) => header.values[columns.get(key)!]!.trim()),
  };
}
