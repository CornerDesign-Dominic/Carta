import { describe, expect, it } from 'vitest';
import { calculateBreakEven } from '../src/components/tools/break-even/breakEvenUtils.js';

const example = {
  fixedCosts: '50',
  fixedCostPeriod: 'monthly',
  pricePerUnit: '8,99',
  variableCostPerUnit: '2',
  capacity: '20',
  capacityPeriod: 'monthly',
};

describe('break-even decimal inputs', () => {
  it('calculates the same result for a decimal point and a decimal comma', () => {
    const comma = calculateBreakEven(example);
    expect(comma).toMatchObject({
      status: 'success',
      breakEvenUnits: 86,
      monthsToBreakEven: 4.3,
      capacityPeriodWarning: expect.stringContaining('nicht erreichbar'),
    });
    expect(comma.contributionMargin).toBeCloseTo(6.99, 10);
    expect(calculateBreakEven({ ...example, pricePerUnit: '8.99' })).toEqual(comma);
  });

  it.each([
    ['fixedCosts', '50.25', '50,25'],
    ['variableCostPerUnit', '2.25', '2,25'],
    ['capacity', '20.5', '20,5'],
    ['variableCostPerUnit', '.50', ',50'],
    ['variableCostPerUnit', '0.125', '0,125'],
  ])('supports both decimal separators in %s (%s)', (field, dot, comma) => {
    const result = calculateBreakEven({ ...example, [field]: comma });
    expect(result.status).toBe('success');
    expect(calculateBreakEven({ ...example, [field]: dot })).toEqual(result);
  });

  it('keeps plain integers and unambiguous German thousands formats', () => {
    const plainPrice = calculateBreakEven({ ...example, pricePerUnit: '899' });
    expect(plainPrice).toMatchObject({ status: 'success', breakEvenUnits: 1, contributionMargin: 897 });

    const grouped = calculateBreakEven({ ...example, fixedCosts: '1.234,56' });
    expect(grouped.status).toBe('success');
    expect(grouped).toEqual(calculateBreakEven({ ...example, fixedCosts: '1234,56' }));
    expect(calculateBreakEven({ ...example, fixedCosts: '1.234.567' })).toEqual(
      calculateBreakEven({ ...example, fixedCosts: '1234567' }),
    );
  });

  it.each(['fixedCosts', 'pricePerUnit', 'variableCostPerUnit', 'capacity'])(
    'does not guess the meaning of an ambiguous value in %s',
    (field) => {
      expect(calculateBreakEven({ ...example, [field]: '1.234' })).toEqual({
        status: 'invalid',
        message: expect.stringContaining('eindeutig'),
      });
    },
  );

  it.each(['8,99 €', '1,234.56', '1.2.3', '8.99abc', '8e2', '8.', ','])(
    'rejects malformed or incomplete input %s',
    (value) => {
      expect(calculateBreakEven({ ...example, pricePerUnit: value }).status).toBe('invalid');
    },
  );

  it('leaves capacity optional and keeps zero variable costs valid', () => {
    const result = calculateBreakEven({ ...example, variableCostPerUnit: '0,00', capacity: '' });
    expect(result).toMatchObject({ status: 'success', breakEvenUnits: 67 });
    expect(result).not.toHaveProperty('capacity');
    expect(calculateBreakEven({ ...example, capacity: '0' }).message).toContain('größer als 0');
    expect(calculateBreakEven({ ...example, fixedCosts: '-1' }).message).toContain('nicht negativ');
    expect(calculateBreakEven({ ...example, pricePerUnit: '' }).status).toBe('invalid');
  });
});
