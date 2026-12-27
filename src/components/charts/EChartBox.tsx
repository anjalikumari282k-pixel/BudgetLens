import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { Table as TableIcon, BarChart3 } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';

export interface ChartTableRow {
  [key: string]: string | number;
}

interface EChartBoxProps {
  title: string;
  subtitle?: string;
  option: echarts.EChartsOption;
  height?: number;
  tableData?: ChartTableRow[];
  onChartClick?: (params: unknown) => void;
  rightSlot?: React.ReactNode;
}

export const EChartBox: React.FC<EChartBoxProps> = ({
  title,
  subtitle,
  option,
  height = 300,
  tableData,
  onChartClick,
  rightSlot,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const clickRef = useRef(onChartClick);
  clickRef.current = onChartClick;

  const theme = useAppStore((s) => s.theme);
  const [showTable, setShowTable] = useState(false);

  // Initialize ECharts once per theme; keep container mounted to avoid React/ECharts removeChild conflicts
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const instance = echarts.init(el, theme === 'dark' ? 'dark' : undefined);
    chartRef.current = instance;

    instance.on('click', (params) => {
      clickRef.current?.(params);
    });

    let lastW = el.clientWidth;
    let lastH = el.clientHeight;
    let rafId = 0;

    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (w > 0 && h > 0 && (w !== lastW || h !== lastH)) {
          lastW = w;
          lastH = h;
          instance.resize();
        }
      });
    });
    observer.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      instance.dispose();
      chartRef.current = null;
    };
  }, [theme]);

  useEffect(() => {
    if (chartRef.current) {
      chartRef.current.setOption(
        {
          backgroundColor: 'transparent',
          textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
          ...option,
        },
        { notMerge: true, lazyUpdate: true }
      );
    }
  }, [option, theme]);

  useEffect(() => {
    if (!showTable && chartRef.current) {
      const raf = requestAnimationFrame(() => chartRef.current?.resize());
      return () => cancelAnimationFrame(raf);
    }
  }, [showTable]);

  const cols = tableData && tableData.length > 0 ? Object.keys(tableData[0]) : [];

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {rightSlot}
          {tableData && tableData.length > 0 && (
            <button
              type="button"
              onClick={() => setShowTable((v) => !v)}
              title={showTable ? 'Show chart view' : 'View chart data as table'}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {showTable ? <BarChart3 className="w-3.5 h-3.5" /> : <TableIcon className="w-3.5 h-3.5" />}
              <span>{showTable ? 'Chart' : 'Table'}</span>
            </button>
          )}
        </div>
      </div>

      {showTable && tableData && (
        <div className="overflow-auto" style={{ height }}>
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                {cols.map((c) => (
                  <th key={c} className="px-2.5 py-2 font-semibold border-b border-slate-200 dark:border-slate-700">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
              {tableData.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  {cols.map((c) => (
                    <td key={c} className="px-2.5 py-1.5 text-slate-700 dark:text-slate-300">
                      {row[c]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={showTable ? 'hidden' : 'block'}>
        <div
          ref={containerRef}
          style={{ height }}
          className="w-full"
          role="img"
          aria-label={title}
        />
      </div>
    </div>
  );
};
