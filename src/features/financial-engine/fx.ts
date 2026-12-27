import { CurrencyCode, FxRateRecord } from '../../types/financial';

export function buildBudgetFxMap(fxRates: FxRateRecord[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of fxRates) {
    map.set(`${r.period}|${r.source_currency}`, r.budget_rate);
  }
  return map;
}

export function getAverageFxRate(
  fxRates: FxRateRecord[],
  currency: CurrencyCode,
  period: string
): number {
  if (currency === 'INR') return 1;
  const row = fxRates.find((r) => r.period === period && r.source_currency === currency);
  return row ? row.actual_average_rate : 1;
}

export function decomposeFxVariance(
  reportedActualInr: number,
  constantCurrencyActualInr: number,
  budgetInr: number
) {
  const operationalVariance = constantCurrencyActualInr - budgetInr;
  const fxVariance = reportedActualInr - constantCurrencyActualInr;
  const totalVariance = reportedActualInr - budgetInr;
  return {
    operationalVariance,
    fxVariance,
    totalVariance,
  };
}
