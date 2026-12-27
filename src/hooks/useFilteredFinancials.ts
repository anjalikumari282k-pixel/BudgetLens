import { useMemo } from 'react';
import { useAppStore } from '../stores/useAppStore';
import {
  aggregatePnl,
  getPeriodsForHorizon,
  getPriorYearPeriods,
} from '../features/financial-engine/pnl';
import { buildBudgetFxMap, getAverageFxRate } from '../features/financial-engine/fx';

export function useFilteredFinancials() {
  const {
    financials,
    fxRates,
    selectedPeriod,
    horizon,
    marketId,
    currency,
    displayUnit,
    comparisonBasis,
    useConstantCurrency,
  } = useAppStore();

  return useMemo(() => {
    const activePeriods = getPeriodsForHorizon(selectedPeriod, horizon);
    const activePeriodSet = new Set(activePeriods);
    const priorYearPeriods = getPriorYearPeriods(activePeriods);
    const priorYearSet = new Set(priorYearPeriods);

    const budgetFxMap = buildBudgetFxMap(fxRates);
    const displayFxRate = getAverageFxRate(fxRates, currency, selectedPeriod);

    const actualPnl = aggregatePnl(
      financials,
      activePeriodSet,
      ['ACT', 'FCST'],
      marketId,
      'ALL',
      useConstantCurrency,
      budgetFxMap
    );

    const budgetPnl = aggregatePnl(
      financials,
      activePeriodSet,
      ['BUD'],
      marketId,
      'ALL',
      false
    );

    const priorYearPnl = aggregatePnl(
      financials,
      priorYearSet,
      ['ACT'],
      marketId,
      'ALL',
      useConstantCurrency,
      budgetFxMap
    );

    const comparisonPnl = comparisonBasis === 'PY' ? priorYearPnl : budgetPnl;
    const comparisonLabel = comparisonBasis === 'PY' ? 'Prior Year' : 'Budget';

    return {
      activePeriods,
      activePeriodSet,
      priorYearSet,
      budgetFxMap,
      displayFxRate,
      actualPnl,
      budgetPnl,
      priorYearPnl,
      comparisonPnl,
      comparisonLabel,
      currency,
      displayUnit,
      selectedPeriod,
      horizon,
      marketId,
      comparisonBasis,
      useConstantCurrency,
    };
  }, [
    financials,
    fxRates,
    selectedPeriod,
    horizon,
    marketId,
    currency,
    displayUnit,
    comparisonBasis,
    useConstantCurrency,
  ]);
}
