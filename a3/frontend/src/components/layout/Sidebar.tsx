"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ViewType } from "../../lib/types";

const sections: [string, [ViewType,string,string][]][] = [
  ["Workspace", [
    ["overview","Overview","M3 3h7v10H3z M14 3h7v6h-7z M3 17h7v4H3z M14 13h7v8h-7z"],
    ["datasets","Datasets","M3 4h18v16H3z M3 9h18 M3 14h18 M9 9v11"],
    ["profile","Data profile","M4 20V10m8 10V4m8 16v-7"],
    ["cleaning","Cleaning studio","M3 17 15 5l4 4L7 21z M6 3v6 M3 6h6 M18 15v6m-3-3h6"]
  ]],
  ["Analysis", [
    ["analytics","Analytics studio","M3 19V4m0 15h18M6 14l5-6 4 3 6-7"],
    ["graph-studio","Graph studio","M10 3a9 9 0 1 0 11 11H10z M14 3v7h7a8 8 0 0 0-7-7"],
    ["forecasting","Forecasting","M2 18l7-7 4 4 8-10 M15 5h6v6"],
    ["anomalies","Anomalies","M2 12h5l3-9 4 18 3-9h5"],
    ["whatif","What-if analysis","M3 7h6m4 0h8M3 17h11m4 0h3M9 5h4v4H9zM14 15h4v4h-4z"]
  ]],
  ["Insights", [
    ["copilot","AI copilot","M10 4q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9z M19 2v6m-3-3h6"],
    ["reports","Reports","M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6m-6 5h6"]
  ]]
];

export function Sidebar({currentView,onSelectView}: {
  currentView: ViewType;
  onSelectView: (view: ViewType) => void;
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [query,setQuery]=useState("");
  useEffect(()=>{
    function shortcut(e: KeyboardEvent){
      if((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==="k" && !document.querySelector("dialog[open]")){
        e.preventDefault();
        drawer.current?.showModal();
        drawer.current?.querySelector("input")?.focus();
      }
    }
    window.addEventListener("keydown",shortcut);
    return ()=>window.removeEventListener("keydown",shortcut);
  },[]);
  const results=sections.flatMap(([,items])=>items).filter(([id,label])=>
    (id+" "+label).toLowerCase().includes(query.toLowerCase().trim()));
  const menu = <nav aria-label="Workspace tools">
    <Link href="/" className="brand"><i aria-hidden="true">A</i>A3 Agent</Link>
    <button className="findTool" onClick={()=>{drawer.current?.showModal();drawer.current?.querySelector("input")?.focus()}}>Find a tool <kbd>Ctrl K</kbd></button>
    <input className="toolQuery" type="search" aria-label="Find a tool" placeholder="Find a tool…" value={query}
      onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{
        if(e.key==="Enter" && results.length) {drawer.current?.close();onSelectView(results[0][0])}
      }}/>
    {!results.length && <p className="px-5 pt-5 text-sm">No matching tools</p>}
    {sections.map(([group,items]) => <section key={group}>
      <h2>{group}</h2>
      {items.filter(item=>results.includes(item)).map(([id,label,path]) =>
        <button key={id} aria-current={id === currentView ? "page" : undefined}
          onClick={() => { drawer.current?.close(); onSelectView(id); window.scrollTo(0,0); }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={path}/></svg>
          {label}
        </button>)}
    </section>)}
    <Link className="helpLink" href="/#questions">Help & data storage ↗</Link>
  </nav>;
  const tabs = ["overview","datasets","graph-studio","copilot"];
  return <>
    <nav className="dock" aria-label="Quick access">
      {tabs.map((id,i)=>{
        const item = sections.flatMap(([,items])=>items).find(([key])=>key===id)!;
        return <button key={id} aria-current={currentView===id ? "page" : undefined}
          onClick={()=>{onSelectView(item[0]); window.scrollTo(0,0)}}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={item[2]}/></svg>
          {["Home","Datasets","Charts","Copilot"][i]}
        </button>
      })}
      <button onClick={()=>drawer.current?.showModal()} aria-current={!tabs.includes(currentView) ? "page" : undefined}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"><path d="M5 12h.1 M12 12h.1 M19 12h.1"/></svg>More
      </button>
    </nav>
    <aside className="rail">{menu}</aside>
    <button className="menuTrigger" aria-label="Open navigation" onClick={() => drawer.current?.showModal()}>☰</button>
    <dialog ref={drawer} aria-label="Navigation" className="drawer" onClose={()=>setQuery("")} onClick={e => {if(e.target === e.currentTarget) drawer.current?.close()}}>
      <button className="dismiss" aria-label="Close navigation" onClick={() => drawer.current?.close()}>×</button>
      {menu}
    </dialog>
  </>;
}
