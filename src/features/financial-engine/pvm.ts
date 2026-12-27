export interface PvmSkuInput {
  productId: string;
  baselineQty: number;
  baselineRevenueInr: number;
  baselineRevenueConstantInr?: number;
  actualQty: number;
  actualRevenueInr: number;
  actualRevenueConstantInr?: number;
}

export interface PvmBridgeResult {
  baselineRevenue: number;
  volumeEffect: number;
  mixEffect: number;
  priceEffect: number;
  newProductEffect: number;
  discontinuedEffect: number;
  fxEffect: number;
  actualRevenue: number;
  reconciliationDiff: number;
}

/**
 * Reconciling Price-Volume-Mix (PVM) + New/Discontinued + FX Revenue Bridge.
 *
 * For comparable SKUs (baselineQty > 0 && actualQty > 0):
 *   Volume effect = (Q1 - Q0) * SUM(s0i * p0i)
 *   Mix effect    = Q1 * SUM((s1i - s0i) * p0i)
 *   Price effect  = SUM(q1i * (p1i - p0i))
 *
 * FX effect is isolated separately when constant-currency figures are supplied.
 */
export function computePvmBridge(items: PvmSkuInput[]): PvmBridgeResult {
  let baselineRevenue = 0;
  let actualRevenue = 0;
  let newProductEffect = 0;
  let discontinuedEffect = 0;
  let fxEffect = 0;

  const comparable: {
    q0: number;
    q1: number;
    r0: number;
    r1: number;
    p0: number;
    p1: number;
  }[] = [];

  for (const item of items) {
    baselineRevenue += item.baselineRevenueInr;
    actualRevenue += item.actualRevenueInr;

    const r0Op = item.baselineRevenueConstantInr ?? item.baselineRevenueInr;
    const r1Op = item.actualRevenueConstantInr ?? item.actualRevenueInr;
    fxEffect += (item.actualRevenueInr - r1Op) - (item.baselineRevenueInr - r0Op);

    if (item.baselineQty <= 0 && item.actualQty > 0) {
      newProductEffect += r1Op;
    } else if (item.baselineQty > 0 && item.actualQty <= 0) {
      discontinuedEffect -= r0Op;
    } else if (item.baselineQty > 0 && item.actualQty > 0) {
      comparable.push({
        q0: item.baselineQty,
        q1: item.actualQty,
        r0: r0Op,
        r1: r1Op,
        p0: r0Op / item.baselineQty,
        p1: r1Op / item.actualQty,
      });
    }
  }

  const Q0 = comparable.reduce((s, c) => s + c.q0, 0);
  const Q1 = comparable.reduce((s, c) => s + c.q1, 0);

  let volumeEffect = 0;
  let mixEffect = 0;
  let priceEffect = 0;

  if (Q0 > 0 && Q1 > 0) {
    const weightedP0 = comparable.reduce((s, c) => s + (c.q0 / Q0) * c.p0, 0);
    volumeEffect = (Q1 - Q0) * weightedP0;
    mixEffect = Q1 * comparable.reduce((s, c) => s + ((c.q1 / Q1) - (c.q0 / Q0)) * c.p0, 0);
    priceEffect = comparable.reduce((s, c) => s + c.q1 * (c.p1 - c.p0), 0);
  }

  const bridgedTotal =
    baselineRevenue +
    volumeEffect +
    mixEffect +
    priceEffect +
    newProductEffect +
    discontinuedEffect +
    fxEffect;

  return {
    baselineRevenue,
    volumeEffect,
    mixEffect,
    priceEffect,
    newProductEffect,
    discontinuedEffect,
    fxEffect,
    actualRevenue,
    reconciliationDiff: actualRevenue - bridgedTotal,
  };
}
