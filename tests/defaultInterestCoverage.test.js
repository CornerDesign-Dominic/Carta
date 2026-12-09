import { beforeEach, describe, expect, it, vi } from 'vitest';
import { calculateDefaultInterest } from '../src/components/tools/default-interest/defaultInterestUtils.js';

const { rates } = vi.hoisted(() => ({ rates: [] }));

vi.mock('../src/components/tools/lateInterest/baseInterestRates.js', () => ({
  baseInterestRates: rates,
  currentBaseInterestRate: 1.52,
}));

const decemberRate = {
  validFrom: '2026-07-01',
  validTo: '2026-12-31',
  baseRate: 1.52,
  businessDefaultRate: 10.52,
  consumerDefaultRate: 6.52,
};

// Synthetic fixture only: this is not the official January rate.
const januaryRate = {
  validFrom: '2027-01-01',
  validTo: '2027-06-30',
  baseRate: 2,
  businessDefaultRate: 11,
  consumerDefaultRate: 7,
};

function calculate(startDate, endDate, rateOption = 'business') {
  return calculateDefaultInterest({
    amount: '10000',
    customRate: '8',
    endDate,
    rateOption,
    startDate,
  });
}

function expectMissingRate(result) {
  expect(result).toEqual({
    status: 'invalid',
    message: 'Für den Zeitraum ab 01.01.2027 ist kein amtlicher Basiszinssatz hinterlegt.',
  });
}

describe('statutory default interest rate coverage', () => {
  beforeEach(() => {
    rates.splice(0, rates.length, decemberRate);
  });

  it('uses the last covered day when the end date is exclusive', () => {
    const result = calculate('2026-12-30', '2027-01-01');
    expect(result.status).toBe('success');
    expect(result.daysInDefault).toBe(2);
    expect(result.interestAmount).toBeCloseTo(5.76);
  });

  it.each(['2026-12-30', '2027-01-01'])('refuses uncovered January days for a start on %s', (startDate) => {
    expectMissingRate(calculate(startDate, '2027-01-04'));
  });

  it('does not silently fill a gap between two rates', () => {
    rates.push({ ...januaryRate, validFrom: '2027-01-02' });
    expectMissingRate(calculate('2026-12-30', '2027-01-04'));
  });

  it('splits the result at a covered rate change', () => {
    rates.push(januaryRate);
    const result = calculate('2026-12-30', '2027-01-04');
    expect(result.status).toBe('success');
    expect(result.interestPeriods.map(({ days, interestRate }) => [days, interestRate]))
      .toEqual([[2, 10.52], [3, 11]]);
    expect(result.interestAmount).toBeCloseTo(14.81);
  });

  it('preserves the message for dates before 2002', () => {
    expect(calculate('2001-12-31', '2002-01-02')).toEqual({
      status: 'invalid',
      message: 'Historische Basiszinssätze sind erst ab dem 01.01.2002 hinterlegt.',
    });
  });

  it('does not require rate coverage in custom mode', () => {
    expect(calculate('2026-12-30', '2027-01-04', 'custom')).toMatchObject({
      daysInDefault: 5,
      interestRate: 8,
      status: 'success',
    });
  });
});
