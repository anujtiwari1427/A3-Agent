"use client";

import { useState } from "react";

// The twelve monthly observations in the built-in SaaS sample.
const series = [
  [48200,53500,59500,66400,73900,82200,91100,100800,111450,123200,136050,150000],
  [410,455,502,558,620,688,760,840,925,1020,1125,1240]
];
const months = "May Jun Jul Aug Sep Oct Nov Dec Jan Feb Mar Apr".split(" ");

export default function Preview() {
  const [metric,setMetric] = useState(0);
  const [index,setIndex] = useState(11);
  const values = series[metric];
  const value = values[index];
  const change = index ? ((value/values[index-1]-1)*100).toFixed(1) : null;
  return <section className="sampleChart" aria-label="Interactive SaaS sample">
    <div className="sampleTop"><strong>Subscription trends</strong><span>Sample data</span></div>
    <div className="switcher" data-metric={metric}>{["Monthly revenue","Subscribers"].map((label,i)=>
      <button key={label} aria-pressed={i===metric} onClick={()=>setMetric(i)}>{label}</button>)}</div>
    <div className="sampleReadout" aria-live="polite">
      <small>{months[index]} {index<8 ? "2025" : "2026"}</small>
      <div key={metric+"-"+index}><strong>{value.toLocaleString("en-US")}</strong>{change && <span>+{change}% vs {months[index-1]}</span>}</div>
    </div>
    <div className="bars">{values.map((v,i)=>
      <button key={i} aria-label={months[i]+" "+v} aria-pressed={i===index} onClick={()=>setIndex(i)}
        onPointerEnter={e=>{if(e.pointerType==="mouse") setIndex(i)}} onFocus={()=>setIndex(i)}>
        <i style={{animationDelay:180+i*36+"ms",height:100*v/values[11]+"%"}}/><span>{months[i][0]}</span>
      </button>)}</div>
    <small>Select a month to compare it with the previous one.</small>
  </section>;
}
