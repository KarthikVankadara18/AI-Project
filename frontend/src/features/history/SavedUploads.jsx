import React from "react";
import { Database, RefreshCw } from "lucide-react";
import { listSavedUploads } from "../../api/client.js";
import { Button, Card, CardHeader } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData.js";

/** Optional history. When MongoDB is off it stays quiet instead of showing an error. */
export function SavedUploads({ refreshKey, busy, onOpen }) {
  const { data: uploads, loading, failed, reload } = useAsyncData(listSavedUploads, [refreshKey]);
  if (failed) {
    return (
      <p className="history-off"><Database size={14} /> Upload history is off (MongoDB not connected). Validation and exports still work.
        <Button variant="link" onClick={reload}>Retry</Button></p>
    );
  }
  if (loading || !uploads?.length) return null;
  return (
    <Card className="saved-uploads">
      <CardHeader icon={Database} title="Recent uploads"
        aside={<Button variant="link" onClick={reload} disabled={busy}><RefreshCw size={14} /> Refresh</Button>} />
      <div className="saved-list">
        {uploads.map((u) => (
          <div className="saved-row" key={u.upload_id}>
            <div><strong>{u.filename}</strong>
              <span>{new Date(u.uploaded_at).toLocaleString()} · {u.summary.total} records · {u.summary.review} need review</span></div>
            <Button size="sm" disabled={busy} onClick={() => onOpen(u.upload_id)}>Open</Button>
          </div>
        ))}
      </div>
    </Card>
  );
}
