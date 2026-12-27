import { CurrencyCode, DisplayUnit } from '../types/financial';

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  INR: '₹',
  USD: '$',
  SAR: 'SAR ',
  AED: 'AED ',
  SGD: 'S$',
  GBP: '£',
};

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_SYMBOLS[currency] ?? '₹';
}

export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '-';
  const absVal = Math.abs(value);
  const formatted = absVal.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return value < 0 ? `(${formatted})` : formatted;
}

export function formatMoney(
  valueInInr: number | null | undefined,
  currency: CurrencyCode = 'INR',
  unit: DisplayUnit = 'crores',
  fxRateToInr = 1,
  decimals = 2
): string {
  if (valueInInr === null || valueInInr === undefined || !Number.isFinite(valueInInr)) {
    return '-';
  }

  const converted = currency === 'INR' ? valueInInr : valueInInr / Math.max(fxRateToInr, 0.0001);
  const sym = getCurrencySymbol(currency);

  let divisor = 1;
  let suffix = '';
  switch (unit) {
    case 'thousands':
      divisor = 1_000;
      suffix = 'K';
      break;
    case 'lakhs':
      divisor = 100_000;
      suffix = ' L';
      break;
    case 'millions':
      divisor = 1_000_000;
      suffix = 'M';
      break;
    case 'crores':
      divisor = 10_000_000;
      suffix = ' Cr';
      break;
    case 'actual':
    default:
      divisor = 1;
      suffix = '';
      break;
  }

  const scaled = converted / divisor;
  const absScaled = Math.abs(scaled);
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const numStr = absScaled.toLocaleString(locale, {
    minimumFractionDigits: unit === 'actual' ? 0 : decimals,
    maximumFractionDigits: unit === 'actual' ? 0 : decimals,
  });

  const body = `${sym}${numStr}${suffix}`;
  return scaled < -0.0001 ? `(${body})` : body;
}

export function formatPercent(value: number | null | undefined, decimals = 1, showSign = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'N/M';
  const sign = showSign && value > 0 ? '+' : '';
  if (value < 0) {
    return `(${Math.abs(value).toFixed(decimals)}%)`;
  }
  return `${sign}${value.toFixed(decimals)}%`;
}

export function formatBps(bps: number | null | undefined): string {
  if (bps === null || bps === undefined || !Number.isFinite(bps)) return 'N/M';
  const rounded = Math.round(bps);
  if (rounded > 0) return `+${rounded} bps`;
  if (rounded < 0) return `(${Math.abs(rounded)} bps)`;
  return '0 bps';
}

export function safeDivide(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || Math.abs(denominator) < 1e-9) {
    return null;
  }
  return numerator / denominator;
}
