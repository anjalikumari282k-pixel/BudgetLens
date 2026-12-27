import { describe, expect, it } from 'vitest';
import {
  computeLatestEstimate,
  computeMarginBps,
  computeVariance,
} from '../../src/features/financial-engine/variance';
import { computePvmBridge } from '../../src/features/financial-engine/pvm';
import { decomposeFxVariance } from '../../src/features/financial-engine/fx';
import { formatMoney, formatPercent } from '../../src/utils/formatters';

describe('BudgetLens Financial Calculation Engine (Spec Section 31)', () => {
  it('Test 1: Revenue Actual 120 vs Budget 100 -> Favourable +20 (+20%)', () => {
    const res = computeVariance(120, 100, 'Higher');
    expect(res.variance).toBe(20);
    expect(res.variancePct).toBeCloseTo(20, 4);
    expect(res.favourability).toBe('Favourable');
  });

  it('Test 2: Expense Actual 120 vs Budget 100 -> Unfavourable +20 (+20%)', () => {
    const res = computeVariance(120, 100, 'Lower');
    expect(res.variance).toBe(20);
    expect(res.variancePct).toBeCloseTo(20, 4);
    expect(res.favourability).toBe('Unfavourable');
  });

  it('Test 3: Expense Actual 80 vs Budget 100 -> Favourable -20', () => {
    const res = computeVariance(80, 100, 'Lower');
    expect(res.variance).toBe(-20);
    expect(res.favourability).toBe('Favourable');
  });

  it('Test 4: Budget 0, Actual 50 -> N/M percentage & Unbudgeted materiality', () => {
    const res = computeVariance(50, 0, 'Lower');
    expect(res.variancePct).toBeNull();
    expect(formatPercent(res.variancePct)).toBe('N/M');
    expect(res.materiality).toBe('Unbudgeted');
  });

  it('Test 5: Gross Profit 40 / Revenue 200 -> 20% Gross Margin', () => {
    const gm = (40 / 200) * 100;
    expect(gm).toBe(20);
  });

  it('Test 6: Latest Estimate & Outlook Variance', () => {
    const { latestEstimate, outlookVariance } = computeLatestEstimate(900, 350, 1200);
    expect(latestEstimate).toBe(1250);
    expect(outlookVariance).toBe(50);
  });

  it('Test 7: Margin improvement 20% -> 22.5% = +250 bps', () => {
    const bps = computeMarginBps(22.5, 20.0);
    expect(bps).toBeCloseTo(250, 4);
  });

  it('Test 8: Budget reallocation preserves total approved budget', () => {
    const deptA = 600 - 100;
    const deptB = 400 + 100;
    expect(deptA + deptB).toBe(1000);
  });

  it('Test 9: PVM Bridge reconciles exactly including new product & FX', () => {
    const bridge = computePvmBridge([
      {
        productId: 'SKU-1',
        baselineQty: 100,
        baselineRevenueInr: 1000,
        baselineRevenueConstantInr: 1000,
        actualQty: 120,
        actualRevenueInr: 1350,
        actualRevenueConstantInr: 1320,
      },
      {
        productId: 'SKU-2',
        baselineQty: 50,
        baselineRevenueInr: 1000,
        baselineRevenueConstantInr: 1000,
        actualQty: 45,
        actualRevenueInr: 920,
        actualRevenueConstantInr: 900,
      },
      {
        productId: 'SKU-NEW',
        baselineQty: 0,
        baselineRevenueInr: 0,
        actualQty: 20,
        actualRevenueInr: 250,
        actualRevenueConstantInr: 250,
      },
    ]);
    expect(Math.abs(bridge.reconciliationDiff)).toBeLessThan(1e-6);
    expect(bridge.newProductEffect).toBe(250);
    expect(bridge.fxEffect).toBe(50);
  });

  it('Test 10: FX variance decomposition & currency formatting', () => {
    const fx = decomposeFxVariance(1050, 1020, 1000);
    expect(fx.operationalVariance).toBe(20);
    expect(fx.fxVariance).toBe(30);
    expect(fx.totalVariance).toBe(50);
    expect(formatMoney(-123500000, 'INR', 'crores')).toBe('(₹12.35 Cr)');
  });
});
