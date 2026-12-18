import { describe, expect, it } from 'vitest';

import { CSV_HEADER, prepareCsv } from '@/features/advanced-analysis/csv';

const row = '500,60,25,0.2,70,-5,360,-10';

describe('advanced CSV preparation', () => {
  it('maps readable headers, retains physical lines and labels, and sends only canonical features', () => {
    const result = prepareCsv(
      '\uFEFF' +
        CSV_HEADER.replace('cycle_count,pack_capacity_kwh', 'Pack capacity (kWh),Cycle count') +
        ',Battery label,Comment\r\n\r\n60,500,25,0.2,70,-5,360,-10,"Pack A, used","note\r\nline"\r\n',
      'pack.csv',
    );
    expect(result.canonical).toBe(CSV_HEADER + '\r\n' + row + '\r\n');
    expect(result.rows[0]).toMatchObject({
      line: 3,
      batteryLabel: 'Pack A, used',
      features: { cycle_count: 500, current_avg_a: -10 },
    });
    expect(result.ignoredHeaders).toEqual(['Comment']);
  });

  it.each([
    [CSV_HEADER + ',Cycle count\n' + row + ',800', /more than one column/],
    ['cycle_count\n500', /Missing required columns/],
    [CSV_HEADER + '\n', /at least one/],
    [CSV_HEADER + '\n' + row.replace(',0.2,', ',25%,'), /CSV line 2, Fast charge ratio/],
    [CSV_HEADER + '\n' + row + ',extra', /CSV line 2 has 9 cells/],
    [CSV_HEADER + '\n"' + row, /quote that was not closed/],
  ])('rejects malformed or incomplete inputs', (file, problem) =>
    expect(() => prepareCsv(file, 'battery.csv')).toThrow(problem),
  );
});
