import { useMemo, useState } from "react";
import { PAGE_SIZE, SCOPES } from "../../lib/constants.js";

/** Filter / search / pagination state for the record table. */
export function useRecordFilters(rows, initialScope) {
  const [scope, setScope] = useState(initialScope);
  const [field, setField] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return rows.filter((row) => {
      const flagged = row.issues.length > 0;
      if ((scope === SCOPES.CLEAN && flagged) || (scope === SCOPES.REVIEW && !flagged)) return false;
      if (field && !row.issues.some((i) => i.field === field)) return false;
      return !q || [row.values.name, row.values.employee_id, row.values.department].some((v) => v.toLocaleLowerCase().includes(q));
    });
  }, [rows, scope, field, query]);

  return {
    scope, field, query, page, filtered,
    pageRows: filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    hasPrev: page > 0,
    hasNext: (page + 1) * PAGE_SIZE < filtered.length,
    selectScope: (next) => { setScope(next); setField(""); setPage(0); },
    selectField: (key) => { setScope(SCOPES.REVIEW); setField(key); setQuery(""); setPage(0); },
    clearField: () => { setField(""); setPage(0); },
    setQuery: (value) => { setQuery(value); setPage(0); },
    reset: () => { setScope(SCOPES.ALL); setField(""); setQuery(""); setPage(0); },
    prev: () => setPage((p) => p - 1),
    next: () => setPage((p) => p + 1),
  };
}
