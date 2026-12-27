import React from 'react';
import { ArrowRight, Database, Cpu, FileSpreadsheet, Globe, ShieldCheck, Layers, Server, Sparkles } from 'lucide-react';

export const ArchitectureDiagrams: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* 1. End-to-End Technical Architecture Visual Flow */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            End-to-End Technical Architecture Flow
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Calibrated against public FMCG benchmarks &amp; FX curves → Python &amp; DuckDB QA pipeline → Zero-backend TypeScript engine, Excel model, and Power BI assets
          </p>
        </div>

        {/* Calibration Inputs Strip */}
        <div className="mb-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
          {[
            { title: 'Public Financial References', sub: 'HUL, Nestlé India, Britannia FY25 margin & cost benchmarks' },
            { title: 'Business & Event Assumptions', sub: '5 markets, 24 SKUs, 12 depts & 10 embedded 2026 events' },
            { title: 'Exchange Rate References', sub: '2023–2025 INR averages (SAR, AED, GBP, SGD, USD)' },
          ].map((inp) => (
            <div key={inp.title} className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 px-3 py-2">
              <div className="font-bold text-[#10233F] dark:text-blue-200">{inp.title}</div>
              <div className="text-slate-500 dark:text-slate-400">{inp.sub}</div>
            </div>
          ))}
        </div>

        {/* Visual Flow SVG + Responsive Nodes */}
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[760px]">
            <svg viewBox="0 0 920 296" className="w-full h-auto" role="img" aria-label="End-to-End Technical Architecture Flow Diagram">
              <defs>
                <marker id="arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
                </marker>
                <marker id="arrow-slate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
                </marker>
              </defs>

              {/* Layer Backgrounds */}
              <rect x="8" y="10" width="206" height="248" rx="12" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="1" />
              <text x="22" y="32" fontSize="11" fontWeight="700" fill="#1E40AF">1. DATA ENGINEERING (PYTHON)</text>

              <rect x="242" y="10" width="206" height="248" rx="12" fill="#F5F3FF" stroke="#DDD6FE" strokeWidth="1" />
              <text x="256" y="32" fontSize="11" fontWeight="700" fill="#5B21B6">2. SQL &amp; QA GATE (DUCKDB)</text>

              <rect x="476" y="10" width="206" height="248" rx="12" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="1" />
              <text x="490" y="32" fontSize="11" fontWeight="700" fill="#065F46">3. BROWSER ENGINE (TS)</text>

              <rect x="710" y="10" width="202" height="248" rx="12" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
              <text x="724" y="32" fontSize="11" fontWeight="700" fill="#0F172A">4. DELIVERY &amp; EXPORTS</text>

              {/* Column 1 Nodes */}
              <rect x="20" y="48" width="182" height="52" rx="8" fill="#FFFFFF" stroke="#93C5FD" />
              <text x="32" y="70" fontSize="11" fontWeight="700" fill="#0F172A">Business &amp; FX Assumptions</text>
              <text x="32" y="87" fontSize="10" fill="#64748B">5 Markets · 24 SKUs · 12 Depts</text>

              <rect x="20" y="120" width="182" height="54" rx="8" fill="#FFFFFF" stroke="#93C5FD" />
              <text x="32" y="142" fontSize="11" fontWeight="700" fill="#0F172A">Synthetic Data Generator</text>
              <text x="32" y="159" fontSize="10" fill="#64748B">122,816 Sales · 11,340 P&amp;L</text>

              <rect x="20" y="194" width="182" height="50" rx="8" fill="#FFFFFF" stroke="#93C5FD" />
              <text x="32" y="216" fontSize="11" fontWeight="700" fill="#0F172A">Star Schema Warehouse</text>
              <text x="32" y="232" fontSize="10" fill="#64748B">8 Dimensions · 9 Fact Tables</text>

              {/* Vertical arrows Col 1 */}
              <line x1="111" y1="100" x2="111" y2="118" stroke="#2563EB" strokeWidth="1.75" markerEnd="url(#arrow-blue)" />
              <line x1="111" y1="174" x2="111" y2="192" stroke="#2563EB" strokeWidth="1.75" markerEnd="url(#arrow-blue)" />

              {/* Column 2 Nodes */}
              <rect x="254" y="48" width="182" height="52" rx="8" fill="#FFFFFF" stroke="#C4B5FD" />
              <text x="266" y="70" fontSize="11" fontWeight="700" fill="#0F172A">DuckDB Analytical SQL</text>
              <text x="266" y="87" fontSize="10" fill="#64748B">YTD, PVM, FX, Backtest SQL</text>

              <rect x="254" y="120" width="182" height="54" rx="8" fill="#FFFFFF" stroke="#C4B5FD" />
              <text x="266" y="142" fontSize="11" fontWeight="700" fill="#0F172A">Automated Reconciliation</text>
              <text x="266" y="159" fontSize="10" fill="#15803D">12/12 Checks Pass · 0 Leaks</text>

              <rect x="254" y="194" width="182" height="50" rx="8" fill="#FFFFFF" stroke="#C4B5FD" />
              <text x="266" y="216" fontSize="11" fontWeight="700" fill="#0F172A">Web Data Optimization</text>
              <text x="266" y="232" fontSize="10" fill="#64748B">Lightweight JSON Extracts</text>

              {/* Vertical arrows Col 2 */}
              <line x1="345" y1="100" x2="345" y2="118" stroke="#2563EB" strokeWidth="1.75" markerEnd="url(#arrow-blue)" />
              <line x1="345" y1="174" x2="345" y2="192" stroke="#2563EB" strokeWidth="1.75" markerEnd="url(#arrow-blue)" />

              {/* Column 3 Nodes */}
              <rect x="488" y="48" width="182" height="52" rx="8" fill="#FFFFFF" stroke="#6EE7B7" />
              <text x="500" y="70" fontSize="11" fontWeight="700" fill="#0F172A">Synchronized Filter State</text>
              <text x="500" y="87" fontSize="10" fill="#64748B">Period · Market · FX · Unit</text>

              <rect x="488" y="120" width="182" height="54" rx="8" fill="#FFFFFF" stroke="#6EE7B7" />
              <text x="500" y="142" fontSize="11" fontWeight="700" fill="#0F172A">Financial Engine (TS)</text>
              <text x="500" y="159" fontSize="10" fill="#64748B">P&amp;L · PVM · Forecast · GoalSeek</text>

              <rect x="488" y="194" width="182" height="50" rx="8" fill="#FFFFFF" stroke="#6EE7B7" />
              <text x="500" y="216" fontSize="11" fontWeight="700" fill="#0F172A">Interactive Dashboards</text>
              <text x="500" y="232" fontSize="10" fill="#64748B">9 Pages · Saved Scenarios</text>

              {/* Vertical arrows Col 3 */}
              <line x1="579" y1="100" x2="579" y2="118" stroke="#2563EB" strokeWidth="1.75" markerEnd="url(#arrow-blue)" />
              <line x1="579" y1="174" x2="579" y2="192" stroke="#2563EB" strokeWidth="1.75" markerEnd="url(#arrow-blue)" />

              {/* Column 4 Nodes */}
              <rect x="724" y="48" width="174" height="52" rx="8" fill="#10233F" />
              <text x="736" y="70" fontSize="11" fontWeight="700" fill="#FFFFFF">Cloudflare Pages Hosting</text>
              <text x="736" y="87" fontSize="10" fill="#93C5FD">Fast Static CDN · Zero Server</text>

              <rect x="724" y="120" width="174" height="54" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
              <text x="736" y="142" fontSize="11" fontWeight="700" fill="#0F172A">14-Sheet Excel Model</text>
              <text x="736" y="159" fontSize="10" fill="#64748B">SUMIFS + Validation Checks</text>

              <rect x="724" y="194" width="174" height="50" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
              <text x="736" y="216" fontSize="11" fontWeight="700" fill="#0F172A">Power BI &amp; Board Packs</text>
              <text x="736" y="232" fontSize="10" fill="#64748B">DAX Measures + Print MBR</text>

              {/* Clean Orthogonal Inter-Column Connectors (Zero Box Crossing) */}
              {/* Col 1 -> Col 2 (stepped cleanly in gutter) */}
              <path d="M 202 219 L 228 219 L 228 74 L 252 74" fill="none" stroke="#2563EB" strokeWidth="1.75" markerEnd="url(#arrow-blue)" />
              {/* Col 2 -> Col 3 (stepped cleanly in gutter) */}
              <path d="M 436 219 L 462 219 L 462 74 L 486 74" fill="none" stroke="#2563EB" strokeWidth="1.75" markerEnd="url(#arrow-blue)" />
              {/* Col 3 -> Col 4 (stepped cleanly in gutter to Cloudflare Pages) */}
              <path d="M 670 219 L 696 219 L 696 74 L 722 74" fill="none" stroke="#2563EB" strokeWidth="1.75" markerEnd="url(#arrow-blue)" />

              {/* Companion Export Bus routed cleanly underneath all layers */}
              <path d="M 111 244 L 111 278 L 811 278 L 811 246" fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="5 4" markerEnd="url(#arrow-slate)" />
              <text x="460" y="273" fontSize="10" fontWeight="600" textAnchor="middle" fill="#64748B">
                Automated Excel Workbook &amp; Power BI Export Pipeline
              </text>
            </svg>
          </div>
        </div>

        {/* Expanded Explanation of Excel, Power BI & Browser Export Pipelines */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
            How the Export &amp; Companion Pipeline Works
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
              <div className="font-bold text-slate-900 dark:text-white mb-1">1. Build-Time Excel Financial Model</div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Reads the validated star schema and compiles <code>BudgetLens_Financial_Model.xlsx</code> (14 sheets) with live <code>SUMIFS</code>, <code>IFERROR</code>, cross-sheet links, colour-coded inputs/formulas, and a <code>Validation Checks</code> tab reconciling to the web app.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
              <div className="font-bold text-slate-900 dark:text-white mb-1">2. Power BI Companion Assets</div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Publishes clean star-schema CSVs paired with documented DAX measures, Power Query steps, and relationship blueprints so BI teams can connect directly without re-cleaning data.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
              <div className="font-bold text-slate-900 dark:text-white mb-1">3. In-App Self-Service Exports</div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Every filtered P&amp;L, Variance table, Rolling Forecast, Scenario, and Management Reporting Pack exports directly from the browser as formula-injection-safe CSV, multi-sheet Excel (<code>.xlsx</code>), JSON, or Print/PDF.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Enterprise Scaling & Business Adoption Flow */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Enterprise Scaling Blueprint (Adapting for Any Organization)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            How BudgetLens transitions from a zero-backend portfolio showcase to a live multi-user enterprise FP&amp;A platform
          </p>
        </div>

        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {[
            {
              icon: Database,
              badge: 'Stage 1',
              title: 'Live ERP & CRM Connectors',
              desc: 'Replace synthetic CSVs with automated SAP, NetSuite, Tally, or Dynamics GL & POS extracts.',
              accent: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800',
            },
            {
              icon: Server,
              badge: 'Stage 2',
              title: 'Cloud Warehouse & QA',
              desc: 'Run the star schema & 10 SQL models on Snowflake, BigQuery, or MotherDuck with nightly checks.',
              accent: 'text-purple-600 bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800',
            },
            {
              icon: ShieldCheck,
              badge: 'Stage 3',
              title: 'RBAC & Budget Workflows',
              desc: 'Add SSO auth, department-level row security, approval workflows, and immutable audit logs.',
              accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800',
            },
            {
              icon: Sparkles,
              badge: 'Stage 4',
              title: 'Automated Board Packs',
              desc: 'Schedule MBR/QBR PDF packs, variance alerts, and optional grounded LLM commentary.',
              accent: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800',
            },
          ].map((step, idx, arr) => {
            const Icon = step.icon;
            return (
              <React.Fragment key={step.badge}>
                <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${step.accent}`}>
                      <Icon className="w-3.5 h-3.5" />
                      {step.badge}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{step.title}</div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{step.desc}</p>
                </div>
                {idx < arr.length - 1 && (
                  <div className="hidden lg:flex items-center justify-center text-[#2563EB] shrink-0">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1"><Layers className="w-3.5 h-3.5 text-[#2563EB]" /> Modular TypeScript Engine</span>
          <span className="inline-flex items-center gap-1"><Cpu className="w-3.5 h-3.5 text-emerald-600" /> Zero-Runtime-Server Static Build</span>
          <span className="inline-flex items-center gap-1"><FileSpreadsheet className="w-3.5 h-3.5 text-purple-600" /> Reconciled Excel &amp; Power BI Parity</span>
          <span className="inline-flex items-center gap-1"><Globe className="w-3.5 h-3.5 text-slate-600" /> Multi-Currency Ready</span>
        </div>
      </div>
    </div>
  );
};
