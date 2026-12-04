import React from "react";
import { ArrowDownToLine, ArrowRight, FileUp, FlaskConical, ListChecks, Sparkles } from "lucide-react";
import { Button, Card, CardHeader, FieldIcon } from "../../components/ui";
import { FIELDS } from "../../lib/constants.js";
import { Dropzone } from "./Dropzone.jsx";
import { HeroPreview } from "./HeroPreview.jsx";

const STEPS = [
  { icon: FileUp, title: "Upload", text: "Drop any HR onboarding CSV, or try the sample." },
  { icon: ListChecks, title: "Review", text: "Every failing row gets a plain-English reason." },
  { icon: ArrowDownToLine, title: "Export", text: "Download clean records and an error report." },
];

export function WelcomePage({ busy, onChoose, onFile, onSample, onShowRules }) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="pill"><Sparkles size={14} /> Deterministic HR data validation</span>
          <h1>Catch messy onboarding data <span className="grad-text">before it ships.</span></h1>
          <p>Validate names, emails, phones, Aadhaar, joining dates, departments and duplicate IDs. Aadhaar stays masked everywhere.</p>
          <div className="hero-actions">
            <Button variant="primary" size="lg" disabled={busy} onClick={onChoose}>Upload a CSV <ArrowRight size={16} /></Button>
            <Button variant="glass" size="lg" disabled={busy} onClick={onSample}><FlaskConical size={17} /> Load Sample Messy CSV</Button>
          </div>
        </div>
        <HeroPreview />
      </section>

      <ol className="steps" aria-label="How it works">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} style={{ "--i": i }}>
            <span className="step-icon"><Icon size={19} /></span>
            <div><strong><i>{i + 1}</i> {title}</strong><span>{text}</span></div>
          </li>
        ))}
      </ol>

      <div className="welcome-grid">
        <Card className="upload-card"><Dropzone busy={busy} onChoose={onChoose} onFile={onFile} /></Card>
        <Card className="sample-card">
          <span className="sample-icon"><FlaskConical size={22} /></span>
          <h2>No file handy?</h2>
          <p>Load 18 fictional records full of realistic mistakes: bad emails, short phones, wrong Aadhaar checksums, mixed dates and duplicate IDs.</p>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onSample}>Load Sample Messy CSV <ArrowRight size={16} /></Button>
        </Card>
      </div>

      <Card className="fields-card">
        <CardHeader title="What gets checked" aside={<Button variant="link" onClick={onShowRules}>View rules <ArrowRight size={15} /></Button>}>
          <p>Common column names map automatically. You can remap after upload.</p>
        </CardHeader>
        <div className="field-chips">
          {Object.entries(FIELDS).map(([key, label]) => <span key={key}><FieldIcon field={key} tile size={15} />{label}</span>)}
        </div>
      </Card>
    </>
  );
}
