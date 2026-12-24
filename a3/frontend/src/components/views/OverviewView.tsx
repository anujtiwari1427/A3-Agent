"use client";

import React from "react";
import { AnalyticsData, DatasetInfo, ViewType } from "../../lib/types";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { LineAreaChart } from "../charts/LineAreaChart";
import { DonutChart } from "../charts/DonutChart";

interface OverviewViewProps {
  dataset: DatasetInfo | null;
  analytics: AnalyticsData | null;
  loading: boolean;
  onNavigate: (view: ViewType) => void;
  unavailable: boolean;
  busy: boolean;
  onUpload: () => void;
  onLoadSample: (type: string) => void;
}

export function OverviewView({
  dataset,
  analytics,
  loading,
  onNavigate,
  onLoadSample, busy, onUpload, unavailable,
}: OverviewViewProps) {
  if (!dataset) {
    return (
      <div className="start">
        <section className="hero">
          <svg aria-hidden="true" viewBox="0 0 600 320" preserveAspectRatio="none">
            <defs><linearGradient id="wave"><stop stopColor="#9780ff" stopOpacity="0"/><stop offset=".45" stopColor="#9982ff"/><stop offset="1" stopColor="#61eddb"/></linearGradient></defs>
            {Array.from({length:42},(_,i)=><path key={i} fill="none" stroke="url(#wave)" strokeWidth="1.2"
              d={`M0 ${220+i*3} C230 ${290-i*7} 225 ${-155+i*10} 396 ${125+i*3} S550 ${210-i*6} 630 ${25+i*2}`}/>)}
          </svg>
          <div>
            <small>Analytics workspace</small>
            <h1>Explore your data</h1>
            <p>{unavailable ? "Choose a file to inspect its contents without sending it to the server." : "Upload a dataset to check its quality, discover patterns and forecast trends."}</p>
            <Button onClick={onUpload}>{unavailable ? "Choose file" : "↑ Upload dataset"}</Button>
          </div>
        </section>
        {unavailable ? <section className="localHelp">
          <h2>Preview a file on this device</h2>
          <p>Check column names and the first five rows before uploading. Samples and analysis will return when the server reconnects.</p>
        </section> : <>
        <h2>Try a sample dataset</h2>
        <div className="samples">
          {[["ecommerce","E-commerce","Sales and orders","M3 8h18l-2 13H5z M8 10V6a4 4 0 0 1 8 0v4"],
            ["saas","SaaS","Recurring revenue and churn","M3 20V4m0 16h18M7 14l5-6 3 3 6-7"],
            ["fintech","Fintech","Financial risk","M3 5h18v14H3z M3 10h18 M7 15h4"]].map(([id,title,detail,path])=>
            <button key={id} disabled={busy} onClick={()=>onLoadSample(id)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d={path}/></svg>
              <b>{title}</b><span>{detail}</span>
            </button>)}
        </div>
        </>}
        {busy && <p role="status">Loading sample…</p>}
      </div>
    );
  }

  const qualityScore = analytics?.quality_profile?.overall_score ?? dataset.health_score;
  const numCols = analytics?.columns?.filter((c) => c.type === "numeric") ?? [];
  const primaryMetric = numCols.length > 0 ? numCols[0].name : null;
  const primaryStats = primaryMetric && analytics?.summary ? analytics.summary[primaryMetric] : null;

  // Extract top categorical breakdown for quick donut chart
  const strCols = analytics?.columns?.filter((c) => c.type === "string") ?? [];
  const primaryCat = strCols.length > 0 ? strCols[0].name : null;
  const donutData =
    primaryCat && analytics?.summary?.[primaryCat]?.top_values
      ? analytics.summary[primaryCat].top_values.map((item) => ({
          label: item.value,
          value: item.count,
        }))
      : [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <h1 className="text-2xl font-semibold tracking-tight">Dataset overview</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Records */}
        <Card glow="emerald" className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Total Records</span>
            <Badge variant="emerald">Active</Badge>
          </div>
          <div className="my-3">
            <span className="text-3xl font-bold font-mono text-white">{dataset.row_count.toLocaleString()}</span>
            <span className="text-xs text-gray-400 ml-2">rows</span>
          </div>
          <span className="text-[11px] text-gray-400">{dataset.col_count} columns</span>
        </Card>

        {/* KPI 2: Data Quality Score */}
        <Card glow="blue" className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Data Quality Score</span>
            <Badge variant={qualityScore >= 90 ? "emerald" : qualityScore >= 70 ? "amber" : "red"}>
              {qualityScore >= 90 ? "Pristine" : qualityScore >= 70 ? "Acceptable" : "Action Needed"}
            </Badge>
          </div>
          <div className="my-3 flex items-baseline gap-1">
            <span className="text-3xl font-bold font-mono text-white">{qualityScore}</span>
            <span className="text-sm font-semibold text-gray-400">/ 100</span>
          </div>
          <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-blue-400 rounded-full transition-all duration-500"
              style={{ width: `${qualityScore}%` }}
            />
          </div>
        </Card>

        {/* KPI 3: Primary Metric Mean */}
        <Card glow="purple" className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] truncate max-w-[130px]">
              {primaryMetric ? `Avg ${primaryMetric}` : "Metric Baseline"}
            </span>
            <Badge variant="purple">Mean</Badge>
          </div>
          <div className="my-3">
            <span className="text-3xl font-bold font-mono text-white">
              {primaryStats?.mean !== undefined && primaryStats.mean !== null
                ? primaryStats.mean.toLocaleString(undefined, { maximumFractionDigits: 1 })
                : "—"}
            </span>
          </div>
          <span className="text-[11px] text-gray-400">
            {primaryStats?.std_dev != null ? `StdDev: ±${primaryStats.std_dev.toLocaleString()}` : "Continuous scale"}
          </span>
        </Card>

        {/* KPI 4: Cleanliness Status */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Data Provenance</span>
            <Badge variant={dataset.is_cleaned ? "emerald" : "neutral"}>
              {dataset.is_cleaned ? "Cleaned" : "Raw Original"}
            </Badge>
          </div>
          <div className="my-3">
            <span className="text-base font-semibold text-white truncate block">{dataset.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate("cleaning")}
              className="text-[11px] font-semibold text-[var(--accent-emerald)] hover:underline cursor-pointer"
            >
              Open Cleaning Studio →
            </button>
          </div>
        </Card>
      </div>

      {/* Main Charts & Quality Diagnostic Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Primary Trend Preview */}
        <Card className="lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Trend</h3>
              <p className="text-xs text-[var(--text-muted)]">
                Plotted: {analytics?.chart_data?.series_name || primaryMetric || "Values"}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onNavigate("graph-studio")}>
              Graph Studio ↗
            </Button>
          </div>
          {analytics?.chart_data && !loading ? (
            <LineAreaChart
              labels={analytics.chart_data.labels}
              values={analytics.chart_data.values}
              height={260}
              color="emerald"
            />
          ) : (
            <div className="h-48 flex items-center justify-center text-xs text-gray-500">
              {loading ? "Loading chart…" : "No trend data available."}
            </div>
          )}
        </Card>

        {/* Donut Category Composition / Warnings */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Category Composition</h3>
              <p className="text-xs text-[var(--text-muted)]">{primaryCat || "Categorical distribution"}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onNavigate("profile")}>
              Profile ↗
            </Button>
          </div>
          {donutData.length > 0 ? (
            <DonutChart data={donutData} size={200} />
          ) : (
            <div className="h-48 flex items-center justify-center text-xs text-gray-500">
              No categorical features found.
            </div>
          )}
        </Card>
      </div>

      {/* Quality Warnings & Quick Insight Pills */}
      {analytics?.quality_profile && analytics.quality_profile.warnings.length > 0 && (
        <Card className="border-amber-500/20 bg-amber-500/[0.03]">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-amber-400 text-sm font-bold">⚠ Data Quality Audit Warnings</span>
            <Badge variant="amber">{analytics.quality_profile.warnings.length} issues flagged</Badge>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-gray-300">
            {analytics.quality_profile.warnings.map((w, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-amber-400 shrink-0">•</span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Quick Access Workspace Launchers */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          onClick={() => onNavigate("profile")}
          className="p-4 rounded-2xl glass-card bg-white/[0.02] hover:bg-white/[0.06] transition-all text-center group cursor-pointer border border-white/5"
        >
          <span className="text-2xl mb-1 block group-hover:scale-110 transition-transform">📊</span>
          <span className="text-xs font-semibold text-white block">Data Profile</span>
          <span className="text-[10px] text-gray-400">5-number stats</span>
        </button>

        <button
          onClick={() => onNavigate("cleaning")}
          className="p-4 rounded-2xl glass-card bg-white/[0.02] hover:bg-white/[0.06] transition-all text-center group cursor-pointer border border-white/5"
        >
          <span className="text-2xl mb-1 block group-hover:scale-110 transition-transform">✨</span>
          <span className="text-xs font-semibold text-white block">Clean Studio</span>
          <span className="text-[10px] text-gray-400">Non-destructive</span>
        </button>

        <button
          onClick={() => onNavigate("forecasting")}
          className="p-4 rounded-2xl glass-card bg-white/[0.02] hover:bg-white/[0.06] transition-all text-center group cursor-pointer border border-white/5"
        >
          <span className="text-2xl mb-1 block group-hover:scale-110 transition-transform">🔮</span>
          <span className="text-xs font-semibold text-white block">Forecasting</span>
          <span className="text-[10px] text-gray-400">Confidence bands</span>
        </button>

        <button
          onClick={() => onNavigate("anomalies")}
          className="p-4 rounded-2xl glass-card bg-white/[0.02] hover:bg-white/[0.06] transition-all text-center group cursor-pointer border border-white/5"
        >
          <span className="text-2xl mb-1 block group-hover:scale-110 transition-transform">⚡</span>
          <span className="text-xs font-semibold text-white block">Anomalies</span>
          <span className="text-[10px] text-gray-400">Z-Score / IQR</span>
        </button>

        <button
          onClick={() => onNavigate("whatif")}
          className="p-4 rounded-2xl glass-card bg-white/[0.02] hover:bg-white/[0.06] transition-all text-center group cursor-pointer border border-white/5"
        >
          <span className="text-2xl mb-1 block group-hover:scale-110 transition-transform">🎛️</span>
          <span className="text-xs font-semibold text-white block">What-If</span>
          <span className="text-[10px] text-gray-400">Sensitivity modeling</span>
        </button>

        <button
          onClick={() => onNavigate("reports")}
          className="p-4 rounded-2xl glass-card bg-white/[0.02] hover:bg-white/[0.06] transition-all text-center group cursor-pointer border border-white/5"
        >
          <span className="text-2xl mb-1 block group-hover:scale-110 transition-transform">📄</span>
          <span className="text-xs font-semibold text-white block">Briefings</span>
          <span className="text-[10px] text-gray-400">Executive exports</span>
        </button>
      </div>
    </div>
  );
}

