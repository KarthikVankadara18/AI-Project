import React from "react";
import { ChevronDown, FileSearch } from "lucide-react";
import { Card } from "../../components/ui";

export function SourcePreview({ preview }) {
  if (!preview) return null;
  return (
    <Card as="details" className="source-preview">
      <summary>
        <span className="card-title"><span className="card-title-icon"><FileSearch size={18} /></span><h2>Uploaded data preview</h2></span>
        <span className="hint">First {preview.rows.length} of {preview.total} rows · sensitive numbers masked</span>
        <ChevronDown size={16} className="chev" />
      </summary>
      <div className="table-scroll">
        <table>
          <thead><tr><th>CSV row</th>{preview.headers.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>{preview.rows.map((row) => (
            <tr key={row.row}><td className="num">{row.row}</td>{row.values.map((v, i) => <td key={i}>{v || <em>Blank</em>}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
    </Card>
  );
}
