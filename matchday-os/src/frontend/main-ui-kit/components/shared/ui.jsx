import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Heading,
  Inline,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  xcss,
} from "@forge/react";

import { apiRequest, extractCollection } from "../../api";
import { formatDate, normaliseError, safeText } from "./text";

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

/**
 * useApiList loads a paginated collection endpoint once (and on
 * demand) and returns { items, loading, error, reload }.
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
    const separator = path.includes("?") ? "&" : "?";
    apiRequest(
      `${path}${separator}limit=${pageSize}&pageSize=${pageSize}&page=${page}`,
    )
      .then((payload) => {
        if (cancelled) return;
        const collection = extractCollection(payload);
        setItems(collection.items);
        setMeta(collection.meta || { total: collection.items.length });
      })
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
export { formatDate, normaliseError, safeText };
