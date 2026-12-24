"use client";

import { useEffect, useState } from "react";

// Read a bounded sample, preserving quoted delimiters, escaped quotes and line breaks.
function sampleRows(text: string, separator: string, partial: boolean) {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length && rows.length < 6; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i+1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && c === separator) {
      row.push(cell);
      cell = "";
    } else if (!quoted && (c === "\n" || c === "\r")) {
      if (row.length || cell) rows.push([...row, cell]);
      row = [];
      cell = "";
      if (c === "\r" && text[i+1] === "\n") i++;
    } else cell += c;
  }
  if (!partial && !quoted && rows.length < 6 && (cell || row.length)) rows.push([...row, cell]);
  return rows;
}

async function readPreview(file: File) {
  const limit = 256 * 1024;
  const text = await file.slice(0, limit).text();
  const partial = file.size > limit;
  if (/\.json$/i.test(file.name)) {
    if (partial) return null;
    const data = JSON.parse(text);
    const records = Array.isArray(data) ? data.slice(0,5) : [data];
    if (!records.length || !records.every(r => r && typeof r === "object" && !Array.isArray(r))) return null;
    const keys = [...new Set(records.flatMap(r => Object.keys(r)))];
    return [keys, ...records.map(r => keys.slice(0,30).map(k =>
      Object.hasOwn(r,k) ? typeof r[k] === "string" ? r[k] : JSON.stringify(r[k]) : ""))];
  }
  const sep = /\.tsv$/i.test(file.name) || text.split(/\r?\n/,1)[0].includes("\t") ? "\t" : ",";
  return sampleRows(text, sep, partial);
}

export function FilePreview({file}: {file: File}) {
  const [rows, setRows] = useState<string[][] | null>();
  useEffect(() => {
    let active = true;
    readPreview(file).catch(() => null).then(result => {if (active) setRows(result)});
    return () => {active = false};
  }, [file]);
  if (!rows?.[0]?.length) return <p role="status">{rows === undefined ? "Reading file…" : "No preview available for this file."}</p>;
  const [headers,...data] = rows;
  const fields = headers.slice(0,30);
  return <section className="preview">
    <div><strong>On-device preview</strong><span>{headers.length > 30 ? "First 30 columns" : headers.length + (headers.length === 1 ? " column" : " columns")}</span></div>
    <div className="sheet" tabIndex={0} role="region" aria-label="File preview">
      <table>
        <thead><tr>{fields.map((v,i)=><th key={i}>{v || "Column " + (i+1)}</th>)}</tr></thead>
        <tbody>{data.map((row,n)=><tr key={n}>{fields.map((_,i)=><td key={i}>{row[i] || "—"}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <small>{data.length ? "First " + data.length + (data.length === 1 ? " row" : " rows") : "Header only"} · Scroll sideways for more columns</small>
  </section>
}
