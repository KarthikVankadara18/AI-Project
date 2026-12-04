import { useCallback, useEffect, useState } from "react";

/** Loads data on mount and whenever `deps` change, with loading / failed flags and a manual reload. */
export function useAsyncData(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, failed: false }));
    loader(controller.signal)
      .then((data) => setState({ data, loading: false, failed: false }))
      .catch((error) => { if (error.name !== "AbortError") setState({ data: null, loading: false, failed: true }); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload };
}
