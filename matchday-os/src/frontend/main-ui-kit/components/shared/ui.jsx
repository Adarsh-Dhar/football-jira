import React, { useCallback, useEffect, useState } from "react";
import { Box, Heading, Inline, SectionMessage, Spinner, Stack, Text, xcss } from "@forge/react";

import { apiRequest, extractCollection } from "../../api";
import { capitalize, formatDate, normaliseError, safeText } from "./text";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const softPanelStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderRadius: "border.radius",
  padding: "space.150",
});

// Backend list endpoints validate pageSize with a max of 100 and
// reject anything larger, so requests for bigger result sets have to
// walk pages of 100 instead of asking for one huge page.
const API_MAX_PAGE_SIZE = 100;
const API_MAX_PAGES_PER_LOAD = 20;

// Pagination params callers sometimes embed in the path itself. They
// are stripped and re-applied by the hook so the final URL never
// contains duplicate keys (which the backend's Zod schemas reject).
const PAGINATION_KEYS = new Set(["page", "pageSize", "limit"]);

function splitPaginationParams(path) {
  const qIndex = path.indexOf("?");
  if (qIndex === -1) return { base: path, rest: "", pageSize: null, page: null };
  const base = path.slice(0, qIndex);
  const rest = [];
  let pageSize = null;
  let page = null;
  for (const pair of path.slice(qIndex + 1).split("&")) {
    const eq = pair.indexOf("=");
    const key = eq === -1 ? pair : pair.slice(0, eq);
    const value = eq === -1 ? "" : pair.slice(eq + 1);
    const decodedKey = decodeURIComponent(key);
    if (PAGINATION_KEYS.has(decodedKey)) {
      const n = Number(decodeURIComponent(value));
      if (decodedKey === "pageSize" || decodedKey === "limit") {
        if (Number.isFinite(n) && n > 0) pageSize = n;
      } else if (Number.isFinite(n) && n > 0) {
        page = n;
      }
      continue;
    }
    rest.push(`${encodeURIComponent(decodedKey)}=${encodeURIComponent(decodeURIComponent(value))}`);
  }
  return { base, rest: rest.join("&"), pageSize, page };
}

/**
 * useApiList loads a paginated collection endpoint once (and on
 * demand) and returns { items, loading, error, reload }. `pageSize`
 * is treated as the maximum number of items to collect: values above
 * the backend page cap are fetched across multiple page requests.
 */
export function useApiList(path, { enabled = true, pageSize = 100, page = 1 } = {}) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState(0);

  useEffect(() => {
    if (!enabled || !path) return undefined;
    let cancelled = false;
    setLoading(true);
    setError("");
    const { base, rest, pageSize: pathPageSize, page: pathPage } =
      splitPaginationParams(path);
    const target = Math.max(1, pathPageSize ?? pageSize);
    const startPage = pathPage ?? page;
    const perPage = Math.min(API_MAX_PAGE_SIZE, target);
    const listPath = `${base}${rest ? `?${rest}` : ""}`;
    const separator = listPath.includes("?") ? "&" : "?";

    (async () => {
      const collected = [];
      let total = null;
      let currentPage = startPage;
      const lastPage = startPage + API_MAX_PAGES_PER_LOAD - 1;

      while (currentPage <= lastPage) {
        const payload = await apiRequest(
          `${listPath}${separator}pageSize=${perPage}&page=${currentPage}`,
        );
        if (cancelled) return;
        const collection = extractCollection(payload);
        collected.push(...collection.items);
        if (collection.meta && typeof collection.meta.total === "number") {
          total = collection.meta.total;
        }
        const exhausted =
          collection.items.length < perPage ||
          (total !== null && collected.length >= total) ||
          collected.length >= target;
        if (exhausted) break;
        currentPage += 1;
      }

      setItems(collected.slice(0, target));
      setMeta({ total: total ?? collected.length });
    })()
      .catch((err) => {
        if (!cancelled) {
          setItems([]);
          setError(normaliseError(err));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [path, enabled, pageSize, page, token]);

  const reload = useCallback(() => setToken((t) => t + 1), []);
  return { items, meta, loading, error, reload };
}

/**
 * Forge Select `value` must be an Option object ({ label, value }),
 * not a raw value. This maps a raw value back to its option so
 * controlled selects display their current selection.
 */
export function optionValue(options, raw) {
  if (raw === undefined || raw === null || raw === "") return null;
  const list = Array.isArray(options) ? options : [];
  return list.find((o) => o && o.value === raw) ?? null;
}

/** Small labelled field used across the dedicated screens. */
export function Field({ label, children }) {
  return (
    <Stack space="space.050">
      <Text size="small" color="color.text.subtle">{label}</Text>
      {children}
    </Stack>
  );
}

export function LoadingOrError({ loading, error }) {
  if (loading) {
    return (
      <Inline alignBlock="center" space="space.100">
        <Spinner size="small" />
        <Text color="color.text.subtle" size="small">Loading…</Text>
      </Inline>
    );
  }
  if (error) {
    return <SectionMessage appearance="warning">{error}</SectionMessage>;
  }
  return null;
}

/** Standard panel wrapper matching the dashboard widgets. */
export function Panel({ title, subtitle, action, children }) {
  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Heading as="h3">{title}</Heading>
            {subtitle ? (
              <Text color="color.text.subtle" size="small">{subtitle}</Text>
            ) : null}
          </Stack>
          {action}
        </Inline>
        {children}
      </Stack>
    </Box>
  );
}

export { panelStyles, softPanelStyles };
export { capitalize, formatDate, normaliseError, safeText };
