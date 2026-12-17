import { describe, expect, it } from 'vitest';

import { HEALTH_BAND, HEALTH_BAND_LABELS, healthBandFor } from '@/lib/healthBand';

describe('healthBandFor', () => {
  it('uses the owner thresholds', () => {
    expect(HEALTH_BAND).toEqual({ goodMin: 70, moderateMin: 30 });
  });

  it.each([
    [100, 'good'],
    [70, 'good'],
    [69.99, 'moderate'],
    [30, 'moderate'],
    [29.99, 'low'],
    [0, 'low'],
    [-1, 'check'],
    [Number.NaN, 'check'],
    [105, 'check'],
    [Number.POSITIVE_INFINITY, 'check'],
    [undefined, 'check'],
    [null, 'check'],
    ['85', 'check'],
  ])('puts %s in the %s band', (value, band) => {
    expect(healthBandFor(value)).toBe(band);
  });

  it('labels every band in words', () => {
    expect(HEALTH_BAND_LABELS).toEqual({
      good: 'Good remaining capacity',
      moderate: 'Moderate remaining capacity',
      low: 'Low remaining capacity',
      check: 'Check the measurement',
    });
  });
});
