import { describe, expect, it } from 'vitest';
import { lastCompletePeriod, measuredValues, precedingPeriod } from './measurement';

describe('AI-mätning', () => {
  it('jämför lika många hela datum över månadsskiften och skottdagar', () => {
    expect(precedingPeriod('2024-03-01', '2024-03-28')).toEqual({ start: '2024-02-02', end: '2024-02-29' });
    expect(precedingPeriod('2026-01-01', '2026-01-01')).toEqual({ start: '2025-12-31', end: '2025-12-31' });
    expect(lastCompletePeriod(new Date(2026, 11, 4))).toEqual({ start: '2026-11-06', end: '2026-12-03' });
  });

  it('avvisar ogiltiga datum och omvänd period', () => {
    expect(() => precedingPeriod('2026-02-30', '2026-03-28')).toThrow();
    expect(() => precedingPeriod('2026-02-03', '2026-02-02')).toThrow();
  });

  it('skiljer saknade värden från uppmätt noll och håller Bing separat', () => {
    expect(measuredValues({ clicks: '', impressions: '', citations: '0' })).toEqual({ clicks: null, impressions: null, citations: 0, ctr: null });
    expect(measuredValues({ clicks: '0', impressions: '0', citations: '' }).ctr).toBeNull();
    expect(measuredValues({ clicks: '1', impressions: '40', citations: '200' }).ctr).toBe(2.5);
    expect(() => measuredValues({ clicks: '-1', impressions: '10', citations: '1' })).toThrow();
  });
});
