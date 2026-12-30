import { describe, expect, it } from 'vitest';
import { baseInterestRateOn, baseInterestRates, baseInterestRatesUpdatedAt } from '../src/components/tools/lateInterest/baseInterestRates.js';
import { calculateDefaultInterest } from '../src/components/tools/default-interest/defaultInterestUtils.js';

function calculate(startDate, endDate, rateOption = 'business') {
  return calculateDefaultInterest({ amount: '10000', customRate: '8', startDate, endDate, rateOption });
}

describe('official January 2027 rate', () => {
  it('stores the announced rates separately from the publication date', () => {
    expect(baseInterestRatesUpdatedAt).toBe('2026-12-22');
    expect(baseInterestRates.at(-1)).toEqual({
      validFrom: '2027-01-01', validTo: '2027-06-30', baseRate: 2.02,
      consumerDefaultRate: 7.02, businessDefaultRate: 11.02,
    });
  });
  it('switches at midnight Berlin time and never applies an uncovered rate', () => {
    expect(baseInterestRateOn(new Date('2026-12-31T22:59:59Z'))).toBe(1.52);
    expect(baseInterestRateOn(new Date('2026-12-31T23:00:00Z'))).toBe(2.02);
    expect(baseInterestRateOn(new Date('2027-06-30T21:59:59Z'))).toBe(2.02);
    expect(baseInterestRateOn(new Date('2027-06-30T22:00:00Z'))).toBeNull();
  });
  it.each([['business', 10.52, 11.02, 14.82], ['consumer', 6.52, 7.02, 9.34]])(
    'splits a %s calculation at the year boundary', (mode, oldRate, newRate, amount) => {
      const result = calculate('2026-12-30', '2027-01-04', mode);
      expect(result.status).toBe('success');
      expect(result.daysInDefault).toBe(5);
      expect(result.interestPeriods.map(({ days, interestRate }) => [days, interestRate])).toEqual([[2, oldRate], [3, newRate]]);
      expect(result.interestAmount).toBeCloseTo(amount, 2);
    },
  );
  it('preserves end-date exclusion and both known periods', () => {
    expect(calculate('2026-12-30', '2027-01-01').interestAmount).toBeCloseTo(5.76, 2);
    expect(calculate('2027-01-01', '2027-01-04').interestAmount).toBeCloseTo(9.06, 2);
  });
  it('retains the warning when July 2027 is not covered', () => {
    expect(calculate('2027-06-30', '2027-07-02')).toEqual({
      status: 'invalid',
      message: 'Für den Zeitraum ab 01.07.2027 ist kein amtlicher Basiszinssatz hinterlegt.',
    });
  });
  it('retains calculations with a custom rate', () => {
    const result = calculate('2026-12-30', '2027-01-04', 'custom');
    expect(result.status).toBe('success');
    expect(result.interestAmount).toBeCloseTo(10.96, 2);
  });
});
