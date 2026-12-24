"use client";

import React from "react";
import { AnalyticsData, DatasetInfo, ViewType } from "../../lib/types";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { LineAreaChart } from "../charts/LineAreaChart";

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

  return <Workspace key={dataset.id} dataset={dataset} analytics={analytics} loading={loading}
    open={view=>{onNavigate(view);window.scrollTo(0,0)}}/>;
}

const shortcuts = [
  ["profile","Data profile"],["cleaning","Clean data"],["forecasting","Forecast"],
  ["anomalies","Anomalies"],["whatif","What-if"],["reports","Reports"]
] as const;

function Workspace({dataset,analytics,loading,open}: {
  dataset: DatasetInfo; analytics: AnalyticsData | null; loading: boolean; open:(view:ViewType)=>void
}) {
  const [metric,setMetric] = React.useState("");
  const [category,setCategory] = React.useState("");
  const [distribution,setDistribution] = React.useState(false);
  const [bin,setBin] = React.useState<number>();
  const numeric = analytics?.columns.filter(c=>c.type==="numeric") ?? [];
  const groups = analytics?.columns.filter(c=>c.type==="string" || c.type==="boolean") ?? [];
  const field = metric || numeric[0]?.name;
  const group = category || groups[0]?.name;
  const stats = analytics?.summary[field];
  const bins = stats?.histogram_bins ?? [];
  const peak = Math.max(1,...bins.map(b=>b.count));
  const top = analytics?.summary[group]?.top_values?.slice(0,5) ?? [];
  const quality = analytics?.quality_profile;
  const chart = analytics?.chart_data;
  const missing = analytics?.columns.reduce((n,c)=>n+c.null_count,0);
  const series = analytics?.preview_series?.[field] ?? (field===numeric[0]?.name ? chart?.values : undefined);
  const points = series?.flatMap((value,i)=>value == null ? [] : [{value,label:chart?.labels[i] || "Row "+(i+1)}]) ?? [];
  const showTrend = !distribution && points.length>0;
  const format = (n?:number|null)=>n == null ? "—" : n.toLocaleString(undefined,{maximumFractionDigits:3});
  const current = bin == null ? null : bins[bin];

  return <div className="overview animate-fade-in-up">
    <div className="overviewTitle">
      <div><h1>Dataset overview</h1><p>{dataset.name}</p></div>
      <Button variant="outline" onClick={()=>open("datasets")}>View rows ↗</Button>
    </div>
    <div className="figures">
      {([
        ["Rows",format(dataset.row_count),"datasets","M3 4h18v16H3z M3 10h18 M3 15h18"],
        ["Columns",format(dataset.col_count),"profile","M3 4h18v16H3z M9 4v16 M15 4v16"],
        ["Quality",format(quality?.overall_score ?? dataset.health_score)+"/100","profile","M12 2 3 6v5q0 7 9 11 9-4 9-11V6z M8 12l3 3 5-6"],
        ["Missing cells",format(missing),"cleaning","M12 8v5m0 4v.1 M12 2 1 21h22z"]
      ] as const).map(([label,value,view,path])=>
        <button key={label} onClick={()=>open(view)}>
          <span><svg width="17" height="17" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d={path}/></svg>{label}</span>
          <strong>{value}</strong>
        </button>)}
    </div>
    {loading ? <div role="status" className="animate-shimmer rounded-2xl p-8">Reading columns and calculating statistics…</div> :
    analytics && <div className="panels">
      <Card className="metricPanel">
        {numeric.length ? <>
          <div className="panelHead">
            <h2>Metric explorer</h2>
            <select aria-label="Numeric metric" value={field} onChange={e=>{
              setMetric(e.target.value);setBin(undefined)
            }}>{numeric.map(c=><option key={c.name}>{c.name}</option>)}</select>
          </div>
          <div className="stats">
            <div>Average<strong>{format(stats?.mean)}</strong></div>
            <div>Median<strong>{format(stats?.median)}</strong></div>
            <div>Maximum<strong>{format(stats?.max)}</strong></div>
          </div>
          <div className="modes">
            {points.length ?
              <button aria-pressed={!distribution} onClick={()=>setDistribution(false)}>Trend</button> : null}
            <button aria-pressed={!showTrend} onClick={()=>setDistribution(true)}>Distribution</button>
            <button onClick={()=>open("graph-studio")}>Graph studio ↗</button>
          </div>
          {showTrend ? <>
            <LineAreaChart key={field} values={points.map(p=>p.value)} labels={points.map(p=>p.label)} height={236} color="purple" />
            <p>First {series?.length} rows{points.length !== series?.length ? " · Missing values skipped" : ""}</p>
          </> : bins.length ? <>
            <div className="histogram">{bins.map((b,i)=>
              <button key={i} aria-label={b.bin_label+" · "+b.count+" values"} aria-pressed={i===bin}
                onClick={()=>setBin(i)} onFocus={()=>setBin(i)} onPointerEnter={()=>setBin(i)}>
                <span style={{height:(b.count/peak*78)+"%"}}><b>{b.count}</b></span>
              </button>)}</div>
            <div className="panelHead"><span>{format(stats?.min)}</span><span>{format(stats?.max)}</span></div>
            <p aria-live="polite">{current ? current.bin_label+" · "+current.count+" values ("+current.pct+"%)" : "All numeric values · Select a bar for its range"}</p>
          </> : <p>No distribution available.</p>}
        </> : <><h2>Column types</h2><p>This dataset has no numeric metrics.</p>
          {analytics.columns.slice(0,6).map(c=><div className="panelHead py-2" key={c.name}><strong>{c.name}</strong>{c.type}</div>)}</>}
      </Card>
      <Card>
        <div className="panelHead"><h2>{groups.length ? "Top categories" : "Distinct values"}</h2></div>
        {groups.length ? <select aria-label="Category column" value={group} onChange={e=>setCategory(e.target.value)}>
          {groups.map(c=><option key={c.name}>{c.name}</option>)}</select> : null}
        {(groups.length ? top : analytics.columns.slice(0,5).map(c=>({value:c.name,count:c.unique_count}))).map((item,i)=>{
          const share = item.count / Math.max(1,dataset.row_count)*100;
          return <div className="rank" key={i}>
            <div><span title={String(item.value)}>{String(item.value)}</span><b>{format(item.count)} · {share.toFixed(1)}%</b></div>
            <div><i style={{width:share+"%"}}/></div>
          </div>})}
        {group && !top.length && <p>No categories to display.</p>}
        <button className="profileLink" onClick={()=>open("profile")}>Full data profile →</button>
      </Card>
    </div>}
    {quality?.warnings.length ? <details className="warnings">
      <summary>Quality checks · {quality.warnings.length} flagged</summary>
      {quality.warnings.map((w,i)=><p key={i}>{w}</p>)}
      <Button variant="outline" onClick={()=>open("cleaning")}>Review in cleaning studio</Button>
    </details> : null}
    <div className="tools">{shortcuts.map(([view,label])=><button key={view} onClick={()=>open(view)}>{label}<span>↗</span></button>)}</div>
  </div>
}
