"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";

import { ViewType, DatasetInfo, UserInfo, AnalyticsData } from "../../lib/types";
import { FilePreview } from "../../components/ui/FilePreview";
import { api, ApiError } from "../../lib/api";
import { useToast } from "../../components/layout/Toast";
import { Sidebar } from "../../components/layout/Sidebar";
import { Header } from "../../components/layout/Header";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";

// Feature Views
import { OverviewView } from "../../components/views/OverviewView";
import { DatasetsView } from "../../components/views/DatasetsView";
import { ProfileView } from "../../components/views/ProfileView";
import { CleaningStudio } from "../../components/views/CleaningStudio";
import { AnalyticsStudio } from "../../components/views/AnalyticsStudio";
import { GraphStudio } from "../../components/views/GraphStudio";
import { ForecastingView } from "../../components/views/ForecastingView";
import { AnomalyView } from "../../components/views/AnomalyView";
import { WhatIfView } from "../../components/views/WhatIfView";
import { AICopilotView } from "../../components/views/AICopilotView";
import { ReportsView } from "../../components/views/ReportsView";

const embedded = process.env.NEXT_PUBLIC_A3_ENGINE === "embedded";
const limit = embedded ? 4000000 : 25 * 1024 * 1024;
const maxSize = embedded ? "4 MB" : "25 MB";

export default function DashboardPage() {

  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // App Controller State
  const [ready,setReady] = useState(false);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>("overview");
  const [datasets, setDatasets] = useState<DatasetInfo[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>("");
  const [profile, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loadedAnalyticsId, setLoadedAnalyticsId] = useState<string>("");
  const loadingAnalytics = Boolean(selectedDatasetId) && loadedAnalyticsId !== selectedDatasetId;

  const analytics = loadingAnalytics ? null : profile;
  const [retry, setRetry] = useState(0);
  const [fileError, setFileError] = useState("");
  const [unavailable,setUnavailable] = useState(false);
  const [attempt,setAttempt] = useState(0);
  function chooseFile(file: File) {
    setAttempt(n=>n+1);
    const valid = /\.(csv|json|tsv|txt)$/i.test(file.name) && file.size > 0 && file.size <= limit;
    setSelectedFile(valid ? file : null);
    setFileError(valid ? "" : "Choose a non-empty CSV, JSON, TSV or TXT file up to " + maxSize + ".");
  }
  function closeUpload() {
    if (isUploading) return;
    setUploadModalOpen(false);
    setSelectedFile(null);
    setFileError("");
  }
  // Upload Modal State
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);

  const loadDatasetsList = useCallback(async (targetSelectId?: string) => {
    try {
      const list = await api.listDatasets();
      setUnavailable(false);
      setDatasets(list);

      if (list.length > 0) {
        setSelectedDatasetId((prevSelected) => {
          if (targetSelectId && list.some(d=>d.id===targetSelectId)) return targetSelectId;
          if (prevSelected && list.some((d) => d.id === prevSelected)) return prevSelected;
          return list[0].id;
        });
      } else {
        setSelectedDatasetId("");
        setAnalytics(null);
      }
    } catch {
      setUnavailable(true);
    }
  }, []);

  // 1. Initial Workspace and Datasets Loading
  useEffect(() => {
    let isMounted = true;
    api
      .getMe()
      .then((userData) => {
        if (!isMounted) return;
        setUser(userData);
        void loadDatasetsList().finally(()=>setReady(true));
      })
      .catch(() => {
        if (!isMounted) return;
        if (embedded) { setUnavailable(true); setReady(true); return; }
        setUser({
          id: "local-user",
          email: "admin@localhost",
          full_name: "Local Analyst",
          role: "owner",
          org_id: "local-workspace",
          mode: "local",
        });
        void loadDatasetsList().finally(()=>setReady(true));
      });

    return () => {
      isMounted = false;
    };
  }, []); // Run once on initial mount

  useEffect(()=>{
    if(!ready) return;
    const start = new URLSearchParams(location.search).get("start");
    if(!start) return;
    history.replaceState(history.state,"",location.pathname);
    if(start==="upload") setUploadModalOpen(true);
    if(start==="saas" && !unavailable) void handleLoadSample("saas");
  },[ready]);

  // 2. Load statistical profile when active dataset changes
  useEffect(() => {
    if (!selectedDatasetId) {
      return;
    }

    let isMounted = true;
    const controller = new AbortController();
    api
      .getAnalytics(selectedDatasetId,controller.signal)
      .then((data) => {
        if (isMounted) {
          setAnalytics(data);
          setLoadedAnalyticsId(selectedDatasetId);
        }
      })
      .catch(() => {
        if (isMounted) {
          setAnalytics(null);
          setLoadedAnalyticsId(selectedDatasetId);
        }
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [selectedDatasetId, retry]);

  // Handle 1-Click Sample Dataset Injection
  async function handleLoadSample(type: string) {
    setIsLoadingSample(true);
    try {
      const newDataset = await api.createSampleDataset(type);
      await loadDatasetsList(newDataset.id);
      navigate("overview");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to inject sample dataset";
      toast.error(msg);
    } finally {
      setIsLoadingSample(false);
    }
  }

  // Handle Upload
  async function handleUploadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile || isUploading) return;
    setFileError("");

    setIsUploading(true);
    try {
      const newDataset = await api.uploadDataset(selectedFile);

      setUploadModalOpen(false);
      setSelectedFile(null);
      await loadDatasetsList(newDataset.id);
      navigate("overview");
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 413) {
        setFileError(embedded ? "Try a smaller export (4 MB, 50,000 rows and 500,000 cells maximum)." : "Try a smaller export.");
      } else if (err instanceof ApiError && [400,415,422].includes(err.status)) {
        setFileError(embedded ? err.message : "Check the file format and column headers, then choose a revised file.");
      } else if(err instanceof DOMException && err.name==="QuotaExceededError") {
        setFileError("Device storage is full. Free some space or remove an old dataset.");
      } else if(err instanceof ApiError && err.status===429) {
        setFileError("Too many requests. Please wait a minute before retrying.");
      } else {
        setFileError("Upload failed. Your selection is still here. Check the connection and retry.");
      }
    } finally {
      setIsUploading(false);
    }
  }

  function navigate(view: ViewType) {
    if(!selectedDatasetId && view!=="overview" && view!=="datasets") {
      setUploadModalOpen(true);
      return;
    }
    setCurrentView(view);
    window.scrollTo(0,0);
  }

  const selectedDataset = datasets.find((d) => d.id === selectedDatasetId) || null;

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Sidebar Navigation */}
      <Sidebar
        currentView={currentView}
        onSelectView={navigate}

      />

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          unavailable={unavailable}
          user={user}
          datasets={datasets}
          selectedDatasetId={selectedDatasetId}
          onSelectDataset={setSelectedDatasetId}
          onUploadClick={() => setUploadModalOpen(true)}
          onSampleClick={handleLoadSample}

          isLoadingSample={isLoadingSample || !ready}
        />

        <main key={selectedDatasetId} className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {!ready || isLoadingSample ? <div className="workspaceWait" role="status"><span/>{isLoadingSample ? "Building your sample dashboard…" : "Opening your workspace…"}</div> : <>
          {unavailable && <div className="connection" role="status">
            <span>Server unavailable · File preview works on this device</span>
            <button onClick={async () => {try {await api.getMe(); await loadDatasetsList()} catch {toast.error("Still offline. Try again later.")}}}>Retry</button>
          </div>}
          {selectedDataset && !loadingAnalytics && !analytics && <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-amber-400/10 p-3 text-sm text-amber-200">
            Could not load this dataset’s profile.
            <Button variant="outline" onClick={() => {setLoadedAnalyticsId(""); setRetry(n => n+1)}}>Retry</Button>
          </div>}
          {currentView === "overview" && (
            <OverviewView
              dataset={selectedDataset}
              analytics={analytics}
              loading={loadingAnalytics}
              onNavigate={navigate}
              onLoadSample={handleLoadSample}
              unavailable={unavailable}
              busy={isLoadingSample}
              onUpload={() => setUploadModalOpen(true)}
            />
          )}

          {currentView === "datasets" && (
            <DatasetsView
              datasets={datasets}
              selectedDatasetId={selectedDatasetId}
              onSelectDataset={setSelectedDatasetId}
              onRefreshDatasets={loadDatasetsList}
              onUploadClick={() => setUploadModalOpen(true)}
            />
          )}

          {currentView === "profile" && (
            <ProfileView
              dataset={selectedDataset}
              analytics={analytics}
              loading={loadingAnalytics}
            />
          )}

          {currentView === "cleaning" && (
            <CleaningStudio
              dataset={selectedDataset}
              onCleaningApplied={(newId) => loadDatasetsList(newId)}
            />
          )}

          {currentView === "analytics" && (
            <AnalyticsStudio
              dataset={selectedDataset}
              analytics={analytics}
            />
          )}

          {currentView === "graph-studio" && (
            <GraphStudio
              dataset={selectedDataset}
              analytics={analytics}
            />
          )}

          {currentView === "forecasting" && (
            <ForecastingView
              dataset={selectedDataset}
              analytics={analytics}
            />
          )}

          {currentView === "anomalies" && (
            <AnomalyView dataset={selectedDataset} />
          )}

          {currentView === "whatif" && (
            <WhatIfView
              dataset={selectedDataset}
              analytics={analytics}
            />
          )}

          {currentView === "copilot" && (
            <AICopilotView
              dataset={selectedDataset}
              onNavigate={navigate}
            />
          )}

          {currentView === "reports" && (
            <ReportsView dataset={selectedDataset} />
          )}
          </>}
        </main>
      </div>

      {/* Upload File Modal */}
      <Modal
        isOpen={uploadModalOpen}
        onClose={closeUpload}
        title="Upload dataset"
      >
        <form onSubmit={handleUploadSubmit} className="importForm">
          <input ref={fileInputRef} type="file" accept=".csv,.json,.txt,.tsv" hidden
            onChange={e => {const file=e.target.files?.[0]; if(file) chooseFile(file); e.target.value=""}} />
          <button type="button" className={selectedFile ? "picker picked" : "picker"}
            disabled={isUploading}
            onDragOver={e=>e.preventDefault()}
            onDrop={e=>{e.preventDefault(); if(!isUploading && e.dataTransfer.files[0]) chooseFile(e.dataTransfer.files[0])}}
            onClick={()=>fileInputRef.current?.click()}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
              <path d={selectedFile ? "M4 3h11l5 5v13H4z M14 3v6h6 M8 13h8 M8 17h8 M11 13v4" : "M12 16V3m-5 5 5-5 5 5 M4 15v5h16v-5"}/>
            </svg>
            <span><strong>{selectedFile?.name || "Choose a file"}</strong>
            <small>{selectedFile ? selectedFile.name.split(".").pop()?.toUpperCase() + " · " + (selectedFile.size < 1024 ? selectedFile.size+" B" : (selectedFile.size/1024).toLocaleString(undefined,{maximumFractionDigits:1})+" KB") : "CSV, JSON, TSV or TXT · Up to " + maxSize}</small></span>
            {selectedFile && <b>Change</b>}
          </button>
          {selectedFile && <FilePreview key={attempt} file={selectedFile}/>}
          {fileError ? <p role="alert">{fileError}</p> : unavailable ?
            <p className="offlineNote">The server is unavailable. You can preview a file here and retry the upload later.</p> :
            <p>{embedded ? "Saved in this browser and sent to the server for each analysis. Use non-sensitive data only. Keep your original file." : "Previewed on your device. Upload to share the file with the server."}</p>}
          <footer>
            <Button type="button" variant="outline" disabled={isUploading} onClick={closeUpload}>Cancel</Button>
            <Button type="submit" disabled={!selectedFile || isUploading} loading={isUploading}>
              {isUploading ? "Uploading…" : fileError && selectedFile ? "Retry upload" : "Upload file"}
            </Button>
          </footer>
        </form>
      </Modal>
    </div>
  );
}

