import React from 'react';

export const Logo: React.FC<{ collapsed?: boolean }> = ({ collapsed = false }) => (
  <div className="flex items-center gap-2.5 select-none">
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill="#10233F" />
      <rect x="7" y="16" width="3.5" height="8" rx="1" fill="#60A5FA" />
      <rect x="12.5" y="12" width="3.5" height="12" rx="1" fill="#2563EB" />
      <rect x="18" y="8" width="3.5" height="16" rx="1" fill="#34D399" />
      <circle cx="15.5" cy="14.5" r="7.5" stroke="#FFFFFF" strokeWidth="1.75" strokeOpacity="0.9" />
      <path d="M21 20L25.5 24.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </svg>
    {!collapsed && (
      <div className="leading-tight">
        <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
          Budget<span className="text-[#2563EB]">Lens</span>
        </div>
        <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
          Financial clarity. Better decisions.
        </div>
      </div>
    )}
  </div>
);
