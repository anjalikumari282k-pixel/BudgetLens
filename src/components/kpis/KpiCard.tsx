import React from 'react';
import { ArrowDownRight, ArrowUpRight, Info } from 'lucide-react';
import { Favourability } from '../../types/financial';

interface KpiCardProps {
  label: string;
  value: string;
  comparisonLabel: string;
  comparisonValue: string;
  varianceText: string;
  favourability: Favourability;
  tooltip: string;
  sparkline?: number[];
  onClick?: () => void;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  comparisonLabel,
  comparisonValue,
  varianceText,
  favourability,
  tooltip,
  sparkline = [],
  onClick,
}) => {
  const badgeColor =
    favourability === 'Favourable'
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      : favourability === 'Unfavourable'
      ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-200 dark:border-red-800'
      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700';

  const sparkPoints = (() => {
    if (sparkline.length < 2) return '';
    const min = Math.min(...sparkline);
    const max = Math.max(...sparkline);
    const range = max - min || 1;
    return sparkline
      .map((v, i) => {
        const x = (i / (sparkline.length - 1)) * 72;
        const y = 22 - ((v - min) / range) * 18;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  })();

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm transition-shadow ${
        onClick ? 'cursor-pointer hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
          {label}
        </span>
        <span title={tooltip} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 shrink-0">
          <Info className="w-3.5 h-3.5" />
        </span>
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-2">
        <div className="text-xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
          {value}
        </div>
        {sparkPoints && (
          <svg width="74" height="24" className="shrink-0 overflow-visible" aria-hidden="true">
            <polyline
              fill="none"
              stroke={favourability === 'Unfavourable' ? '#DC2626' : '#2563EB'}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={sparkPoints}
            />
          </svg>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400 tabular-nums truncate">
          {comparisonLabel}: <strong className="font-medium text-slate-700 dark:text-slate-200">{comparisonValue}</strong>
        </span>
        <span className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums shrink-0 ${badgeColor}`}>
          {favourability === 'Favourable' ? (
            <ArrowUpRight className="w-3 h-3" />
          ) : favourability === 'Unfavourable' ? (
            <ArrowDownRight className="w-3 h-3" />
          ) : null}
          {varianceText}
        </span>
      </div>
    </div>
  );
};
