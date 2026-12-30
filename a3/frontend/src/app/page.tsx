import Link from "next/link";
import { SignalWave } from "../components/ui/SignalWave";
import Preview from "./Preview";
import "./launch.css";

export default function Home() {
  return <div className="launch">
    <header>
      <span className="brand"><i aria-hidden="true">A</i>A3 Agent</span>
      <nav aria-label="Product"><a href="#workflow">How it works</a><a href="#questions">Data & privacy</a></nav>
      <Link className="outlineLink" href="/dashboard">Workspace ↗</Link>
    </header>
    <main>
      <section className="pitch">
        <aside className="flow" aria-label="Animation controls"><SignalWave /></aside>
        <div>
          <span className="eyebrow">Free public beta</span>
          <h1>Find the story<br/>in your <em>data.</em></h1>
          <p>Check a spreadsheet for errors, explore trends and build a report. Start with a file or try a sample.</p>
          <div className="startLinks">
            <Link href="/dashboard?start=upload">Upload a file ↑</Link>
            <Link href="/dashboard?start=saas">Explore sample →</Link>
          </div>
          <small>CSV, TSV, JSON or TXT · Up to 4 MB · No sign-up</small>
        </div>
        <Preview/>
      </section>
      <section id="workflow" aria-label="How it works">
        <article><span>01 / Inspect</span><h2>Catch data issues</h2><p>Preview rows on your device. Check missing values and duplicate records before you start.</p></article>
        <article><span>02 / Explore</span><h2>Compare metrics</h2><p>Switch between trends and distributions. Look for outliers and test what happens when an input changes.</p></article>
        <article><span>03 / Share</span><h2>Build a report</h2><p>Review the calculations, then print a summary or save a PDF from your browser.</p></article>
      </section>
      <section id="questions">
        <h2>Before you upload</h2>
        <div>
          <details open><summary>Where does my data go?</summary><p>A3 saves datasets in this browser and sends a copy to the server for each calculation. The analysis service does not keep a dataset library. Anyone using this browser profile can open your saved files. Use non-sensitive data during the beta.</p></details>
          <details><summary>How do I remove a file?</summary><p>Open Datasets, select the delete button and confirm. Copies and cleaned versions are separate files. Clearing site storage removes all saved datasets from this browser. Keep a backup.</p></details>
          <details><summary>What can I import?</summary><p>Use a UTF-8 table with unique column names or a JSON array of flat records. The limits are 4 MB, 150 columns, 50,000 rows and 500,000 cells. Wide tables may need fewer rows for advanced analysis.</p></details>
          <details><summary>What is included in the beta?</summary><p>The workspace is free. There are no paid plans or account sync. Copilot uses built-in statistical rules. Forecasts are estimates, so review the underlying data before making decisions.</p></details>
        </div>
      </section>
    </main>
    <footer><span>A3 Agent · Public beta</span><a href="https://github.com/anujtiwari1427/A3-Agent/issues/new">Report an issue ↗</a></footer>
  </div>;
}
