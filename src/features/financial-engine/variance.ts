import { Favourability, Materiality, MaterialityThresholds } from '../../types/financial';
import { safeDivide } from '../../utils/formatters';

export const DEFAULT_MATERIALITY_THRESHOLDS: MaterialityThresholds = {
  criticalPct: 15,
  criticalAmtInr: 1_000_000, // INR 10 lakh
  highPct: 10,
  highAmtInr: 500_000, // INR 5 lakh
  moderatePct: 5,
  moderateAmtInr: 100_000, // INR 1 lakh
};

export interface VarianceResult {
  actual: number;
  budget: number;
  variance: number;
  variancePct: number | null;
  favourability: Favourability;
  materiality: Materiality;
  utilizationPct: number | null;
  remainingBudget: number;
}

export function classifyFavourability(
  variance: number,
  favourableDirection: 'Higher' | 'Lower',
  tolerance = 1e-6
): Favourability {
  if (Math.abs(variance) <= tolerance) return 'Neutral';
  if (favourableDirection === 'Higher') {
    return variance > 0 ? 'Favourable' : 'Unfavourable';
  }
  return variance < 0 ? 'Favourable' : 'Unfavourable';
}

export function classifyMateriality(
  absVarianceInr: number,
  variancePct: number | null,
  favourability: Favourability,
  budget: number,
  thresholds: MaterialityThresholds = DEFAULT_MATERIALITY_THRESHOLDS
): Materiality {
  if (Math.abs(budget) < 1e-6 && absVarianceInr > 1e-6) {
    return 'Unbudgeted';
  }
  if (favourability !== 'Unfavourable') {
    return absVarianceInr >= thresholds.criticalAmtInr * 5 ? 'Moderate' : 'Low';
  }
  const absPct = variancePct !== null ? Math.abs(variancePct) : 100;
  if (absPct >= thresholds.criticalPct && absVarianceInr >= thresholds.criticalAmtInr) {
    return 'Critical';
  }
  if (absPct >= thresholds.highPct && absVarianceInr >= thresholds.highAmtInr) {
    return 'High';
  }
  if (absPct >= thresholds.moderatePct && absVarianceInr >= thresholds.moderateAmtInr) {
    return 'Moderate';
  }
  // Large absolute variance even when % is small
  if (absVarianceInr >= thresholds.criticalAmtInr * 10) {
    return 'High';
  }
  return 'Low';
}

export function computeVariance(
  actual: number,
  budget: number,
  favourableDirection: 'Higher' | 'Lower',
  thresholds: MaterialityThresholds = DEFAULT_MATERIALITY_THRESHOLDS
): VarianceResult {
  const variance = actual - budget;
  const variancePct =
    Math.abs(budget) < 1e-6 ? null : safeDivide(variance, Math.abs(budget))! * 100;
  const favourability = classifyFavourability(variance, favourableDirection);
  const materiality = classifyMateriality(
    Math.abs(variance),
    variancePct,
    favourability,
    budget,
    thresholds
  );
  const utilizationPct =
    Math.abs(budget) < 1e-6 ? null : (actual / budget) * 100;
  const remainingBudget = budget - actual;

  return {
    actual,
    budget,
    variance,
    variancePct,
    favourability,
    materiality,
    utilizationPct,
    remainingBudget,
  };
}

export function computeMarginBps(currentMarginPct: number | null, priorMarginPct: number | null): number | null {
  if (currentMarginPct === null || priorMarginPct === null) return null;
  return (currentMarginPct - priorMarginPct) * 100;
}

export function computeLatestEstimate(
  closedActualYtd: number,
  remainingForecast: number,
  fullYearBudget: number
) {
  const latestEstimate = closedActualYtd + remainingForecast;
  const outlookVariance = latestEstimate - fullYearBudget;
  return { latestEstimate, outlookVariance };
}

export function computeRequiredRunRate(
  fullYearTarget: number,
  actualYtd: number,
  remainingMonths: number
): { requiredRemaining: number; requiredMonthlyRunRate: number | null } {
  const requiredRemaining = fullYearTarget - actualYtd;
  if (remainingMonths <= 0) {
    return { requiredRemaining, requiredMonthlyRunRate: null };
  }
  return {
    requiredRemaining,
    requiredMonthlyRunRate: requiredRemaining / remainingMonths,
  };
}
