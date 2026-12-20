import { useCallback, useEffect, useState } from "react";

import { apiRequest } from "../../api";
import { normaliseError } from "../shared/ui";

/**
 * useApiResource loads a single (non-paginated) API resource once
 * and on demand. `path` may be null to defer loading until the
 * caller has an id. Returns { data, loading, error, reload }.
 */
export function useApiResource(path, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState(0);

  useEffect(() => {
    if (!enabled || !path) return undefined;
    let cancelled = false;
    setLoading(true);
    setError("");
    (async () => {
      try {
        const payload = await apiRequest(path);
        if (cancelled) return;
        setData(payload?.data ?? payload);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(normaliseError(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [path, enabled, token]);

  const reload = useCallback(() => setToken((t) => t + 1), []);
  return { data, loading, error, reload };
}
