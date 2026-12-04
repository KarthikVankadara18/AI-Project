import React from "react";
import { ArrowLeft } from "lucide-react";
import { fetchRules } from "../../api/client.js";
import { Button, Card, FieldIcon } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData.js";

export function RulesPage({ onBack }) {
  const { data: rules, loading, failed, reload } = useAsyncData(fetchRules);
  return (
    <>
      <div className="page-heading">
        <div><h1>Validation rules</h1><p>How each field is checked and cleaned before export.</p></div>
        <Button onClick={onBack}><ArrowLeft size={16} /> Workspace</Button>
      </div>
      <Card className="rules-card">
        {failed ? <div role="alert" className="rules-state">Could not load the rules. <Button variant="link" onClick={reload}>Retry</Button></div>
          : loading ? <p className="rules-state" aria-live="polite">Loading rules…</p>
          : rules.map((rule) => (
            <div className="rule-item" key={rule.key}>
              <FieldIcon field={rule.key} tile size={19} />
              <div><h3>{rule.label}</h3><p>{rule.description}</p></div>
            </div>
          ))}
      </Card>
    </>
  );
}
