export const breakEvenExampleValues = {
  fixedCosts: '5000',
  fixedCostPeriod: 'monthly',
  pricePerUnit: '150',
  variableCostPerUnit: '60',
  capacity: '',
  capacityPeriod: 'monthly',
};

const currencyFormatter = new Intl.NumberFormat('de-DE', {
  currency: 'EUR',
  minimumFractionDigits: 2,
  style: 'currency',
});

const integerFormatter = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 0,
});

const decimalFormatter = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
});

const percentFormatter = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  style: 'percent',
});

export function createBreakEvenCalculation() {
  return { ...breakEvenExampleValues };
}

export function calculateBreakEven(calculation) {
  const fixedCosts = parseNumber(calculation.fixedCosts);
  const pricePerUnit = parseNumber(calculation.pricePerUnit);
  const variableCostPerUnit = parseNumber(calculation.variableCostPerUnit);
  const capacity = parseNumber(calculation.capacity);
  const fixedCostPeriod = normalizePeriod(calculation.fixedCostPeriod);
  const capacityPeriod = normalizePeriod(calculation.capacityPeriod);

  function invalid(message = 'Bitte fülle alle Pflichtfelder mit gültigen Werten aus.') {
    return { status: 'invalid', message };
  }

  if ([fixedCosts, pricePerUnit, variableCostPerUnit, capacity].some(Number.isNaN)) {
    return invalid('Bitte gib die Zahl eindeutig ein, zum Beispiel 1234, 8,99 oder 8.99.');
  }

  if (fixedCosts === null || pricePerUnit === null || variableCostPerUnit === null) {
    return invalid();
  }

  if (fixedCosts < 0) {
    return invalid('Fixkosten dürfen nicht negativ sein.');
  }

  if (pricePerUnit <= 0) {
    return invalid('Der Verkaufspreis pro Einheit muss größer als 0 sein.');
  }

  if (variableCostPerUnit < 0) {
    return invalid('Variable Kosten pro Einheit dürfen nicht negativ sein.');
  }

  if (capacity !== null && capacity <= 0) {
    return invalid('Die Kapazität muss größer als 0 sein, wenn du sie angibst.');
  }

  const contributionMargin = pricePerUnit - variableCostPerUnit;

  if (contributionMargin <= 0) {
    return invalid('Es ist kein positiver Deckungsbeitrag vorhanden. Der Verkaufspreis muss höher sein als die variablen Kosten.');
  }

  const fixedCostsPerYear = fixedCostPeriod === 'monthly' ? fixedCosts * 12 : fixedCosts;
  const breakEvenUnits = Math.ceil(fixedCostsPerYear / contributionMargin);
  const breakEvenRevenue = breakEvenUnits * pricePerUnit;
  const result = {
    breakEvenRevenue,
    breakEvenUnits,
    contributionMargin,
    fixedCostsPerYear,
    status: 'success',
  };

  if (capacity !== null) {
    const capacityPerYear = capacityPeriod === 'monthly' ? capacity * 12 : capacity;
    const capacityForSelectedPeriod = capacity;
    const selectedPeriodName = capacityPeriod === 'monthly' ? 'Monats' : 'Jahres';
    const selectedPeriodDuration = capacityPeriod === 'monthly' ? 'Monats' : 'Jahres';
    const yearsToBreakEven = breakEvenUnits / capacityPerYear;
    const monthsToBreakEven = yearsToBreakEven * 12;
    const periodUtilization = breakEvenUnits / capacityForSelectedPeriod;

    result.capacity = capacity;
    result.capacityPeriod = capacityPeriod;
    result.capacityPerYear = capacityPerYear;
    result.monthsToBreakEven = monthsToBreakEven;
    result.yearsToBreakEven = yearsToBreakEven;
    result.periodUtilization = periodUtilization;
    result.capacityPeriodWarning = breakEvenUnits > capacityForSelectedPeriod
      ? `Der Break-even ist innerhalb eines ${selectedPeriodDuration} mit dieser Kapazität nicht erreichbar.`
      : `Der Break-even liegt innerhalb der angegebenen ${selectedPeriodName}kapazität.`;
  }

  return result;
}

export function formatCurrency(value) {
  return currencyFormatter.format(value);
}

export function formatUnits(value) {
  return `${integerFormatter.format(Math.ceil(value))} Einheiten`;
}

export function formatCapacityPeriod(period) {
  return period === 'monthly' ? 'monatlich' : 'jährlich';
}

export function formatTimeToBreakEven(result) {
  if (result.monthsToBreakEven < 24) {
    return `ca. ${decimalFormatter.format(result.monthsToBreakEven)} Monate`;
  }

  return `ca. ${decimalFormatter.format(result.yearsToBreakEven)} Jahre`;
}

export function formatUtilization(value) {
  return percentFormatter.format(value);
}

function normalizePeriod(value) {
  return value === 'yearly' ? 'yearly' : 'monthly';
}

function parseNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : Number.NaN;
  }

  const input = String(value ?? '').trim();
  if (input === '') {
    return null;
  }

  let normalized;
  if (/^-?[1-9]\d{0,2}(?:\.\d{3})+,\d+$/.test(input)
    || /^-?[1-9]\d{0,2}(?:\.\d{3}){2,}$/.test(input)) {
    // The comma or repeated groups make German thousands separators unambiguous.
    normalized = input.replace(/\./g, '').replace(',', '.');
  } else if (/^-?[1-9]\d{0,2}\.\d{3}$/.test(input)) {
    // A single group such as "1.234" could mean 1234 or 1.234.
    return Number.NaN;
  } else if (/^-?(?:\d+(?:[,.]\d+)?|[,.]\d+)$/.test(input)) {
    normalized = input.replace(',', '.');
  } else {
    return Number.NaN;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}
