import React from "react";
import { Box, Stack, Text } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import {
  LoadingOrError,
  Panel,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

function rawValue(row, key) {
  // `key` may be a fallback list: first present value wins.
  const keys = Array.isArray(key) ? key : [key];
  for (const k of keys) {
    const value = row?.[k];
    if (value !== null && value !== undefined && value !== "") return value;
  }
  return null;
}

function fieldValue(row, key) {
  const value = rawValue(row, key);
  if (value === null) return null;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return null;
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) {
    const d = new Date(text);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString(undefined, { dateStyle: "medium" });
    }
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  return safeText(text, 60);
}

/**
 * ResourcePanel renders one curated list panel for a domain
 * workspace: a live fetch of a module list endpoint, the first few
 * rows with their key fields and status badge. `columns` is an
 * ordered allowlist of { key, label } display fields.
 */
export default function ResourcePanel({
  title,
  subtitle,
  path,
  columns = [],
  limit = 6,
  pageSize = 25,
}) {
  const { items, loading, error } = useApiList(path, { pageSize });

  return (
    <Panel title={title} subtitle={subtitle}>
      <LoadingOrError loading={loading} error={error} />
      {!loading && items.length === 0 ? (
        <Text color="color.text.subtle" size="small">
          No records.
        </Text>
      ) : (
        <Stack space="space.100">
          {items.slice(0, limit).map((row, index) => (
            <Box key={row.id || index} xcss={softPanelStyles}>
              <Stack space="space.050">
                {columns.map((col) => {
                  const value = fieldValue(row, col.key);
                  if (value === null) return null;
                  return (
                    <Text key={JSON.stringify(col.key)} size="small">
                      <Text color="color.text.subtle">{col.label}: </Text>
                      {value}
                    </Text>
                  );
                })}
                {row.status ? (
                  <StatusBadge status={row.status} />
                ) : null}
              </Stack>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}
