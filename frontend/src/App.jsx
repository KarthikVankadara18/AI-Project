import React, { useRef, useState } from "react";
import { FlaskConical, Upload } from "lucide-react";
import { AppFooter } from "./components/layout/AppFooter.jsx";
import { AppHeader } from "./components/layout/AppHeader.jsx";
import { Button, Notice } from "./components/ui";
import { Dashboard } from "./features/dashboard/Dashboard.jsx";
import { SourceStrip } from "./features/dashboard/SourceStrip.jsx";
import { SavedUploads } from "./features/history/SavedUploads.jsx";
import { ColumnMapper } from "./features/mapping/ColumnMapper.jsx";
import { RulesPage } from "./features/rules/RulesPage.jsx";
import { WelcomePage } from "./features/welcome/WelcomePage.jsx";
import { useValidation } from "./hooks/useValidation.js";
import { PAGES } from "./lib/constants.js";

export default function App() {
  const [page, setPage] = useState(PAGES.WORKSPACE);
  const [mapOpen, setMapOpen] = useState(false);
  const fileInput = useRef(null);
  const v = useValidation();

  const navigate = (next) => { setPage(next); window.scrollTo(0, 0); };
  const chooseFile = () => fileInput.current?.click();
  const onSample = async () => { if (await v.loadSample()) navigate(PAGES.WORKSPACE); };
  const onFile = (file) => { v.loadFile(file); navigate(PAGES.WORKSPACE); };
  const onRemap = async (mapping) => { await v.remap(mapping); setMapOpen(false); };

  return (
    <div className="app-shell">
      <AppHeader page={page} onNavigate={navigate} />
      <input type="file" className="file-input" ref={fileInput} aria-label="Upload onboarding CSV"
        accept=".csv,.tsv,text/csv,text/tab-separated-values"
        onChange={(e) => { const file = e.target.files[0]; e.target.value = ""; onFile(file); }} />
      <main className="container main">
        {v.error && (
          <Notice tone="error" title="Couldn’t process that file." onDismiss={() => v.setError("")}>
            {v.error}{v.report && " Your previous report is still shown below."}
          </Notice>
        )}
        {v.busy && <Notice><span className="spin-dot" /> Validating records…</Notice>}

        {page === PAGES.RULES ? <RulesPage onBack={() => navigate(PAGES.WORKSPACE)} />
          : v.report ? (
            <>
              <div className="page-heading">
                <div><h1>Data health report</h1><p>Review every record, then export the results.</p></div>
                <div className="actions">
                  <Button disabled={v.busy} onClick={onSample}><FlaskConical size={16} /> Load Sample Messy CSV</Button>
                  <Button variant="primary" disabled={v.busy} onClick={chooseFile}><Upload size={16} /> Upload another CSV</Button>
                </div>
              </div>
              <SourceStrip source={v.source} report={v.report} busy={v.busy} onMap={() => setMapOpen(true)} onClear={v.clear} />
              <Dashboard key={v.revision} report={v.report} onMap={v.source.kind === "saved" ? undefined : () => setMapOpen(true)} />
            </>
          ) : <WelcomePage busy={v.busy} onChoose={chooseFile} onFile={onFile} onSample={onSample} onShowRules={() => navigate(PAGES.RULES)} />}

        {page === PAGES.WORKSPACE && <SavedUploads refreshKey={v.historyVersion} busy={v.busy} onOpen={v.openSaved} />}
      </main>
      <AppFooter />
      {mapOpen && v.report && <ColumnMapper schema={v.report.schema} busy={v.busy} onClose={() => setMapOpen(false)} onApply={onRemap} />}
    </div>
  );
}
