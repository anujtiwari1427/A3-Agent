"use client";

import React from "react";
import { DatasetInfo, UserInfo } from "../../lib/types";
import { Button } from "../ui/Button";

interface HeaderProps {
  unavailable: boolean;
  user: UserInfo | null;
  datasets: DatasetInfo[];
  selectedDatasetId: string;
  onSelectDataset: (id: string) => void;
  onUploadClick: () => void;
  onSampleClick: (type: string) => void;
  isLoadingSample?: boolean;
}

export function Header({
  unavailable, user,
  datasets,
  selectedDatasetId,
  onSelectDataset,
  onUploadClick,
  onSampleClick,
  isLoadingSample = false,
}: HeaderProps) {
  return <header className="toolbar">
    <div className="source">
      {datasets.length > 0 && <span>Dataset</span>}
      {datasets.length ? <select aria-label="Active dataset" value={selectedDatasetId} onChange={e=>onSelectDataset(e.target.value)}>
        {datasets.map(d=><option key={d.id} value={d.id}>{d.name} · {d.row_count.toLocaleString()} rows{d.is_cleaned ? " · Cleaned" : ""}</option>)}
      </select> : <strong>A3 Agent</strong>}
    </div>
    {!unavailable && <select aria-label="Load a sample dataset" disabled={isLoadingSample} value="" onChange={e=>onSampleClick(e.target.value)}>
      <option value="" disabled>{isLoadingSample ? "Loading…" : "Samples"}</option>
      <option value="ecommerce">E-commerce</option>
      <option value="saas">SaaS</option>
      <option value="fintech">Fintech</option>
    </select>}
    <Button onClick={onUploadClick}>↑ Upload</Button>
    <span className="avatar" title={user?.full_name || user?.email}>{(user?.full_name || user?.email || "A")[0].toUpperCase()}</span>
  </header>;
}
