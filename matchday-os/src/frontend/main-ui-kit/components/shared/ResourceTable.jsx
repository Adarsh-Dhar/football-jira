import React from "react";
import { Box, Button, DynamicTable, Spinner, Text, xcss } from "@forge/react";

import StatusBadge from "./StatusBadge";

const softPanelStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderRadius: "border.radius",
  padding: "space.200",
});

const SENSITIVE_KEY = /(secret|token|password|email|phone|address|dateOfBirth|birthDate|diagnos|clinical|medicalNote|treatmentNote|counsell|counsel|grievance|safeguard|whistle|bank|salary|wage|contractValue|financialDetail|private|guardian|contact|ipAddress|signature|payload|rawBody|documentUrl|downloadUrl)/i;

function displayValue(record, key) {
  const value = record?.[key];
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return Number.isFinite(value) ? value.toLocaleString() : "—";
  if (Array.isArray(value)) return value.map((item) => String(item)).join(", ");
  if (typeof value === "object") return "—";
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) {
    const date = new Date(text);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    }
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const date = new Date(`${text}T00:00:00`);
    if (!Number.isNaN(date.getTime())) return date.toLocaleDateString();
  }
  return text.length > 60 ? `${text.slice(0, 59)}…` : text;
}

/**
 * ResourceTable renders a DynamicTable for one backend resource.
 * `columns` is an ordered allowlist of field names; sensitive keys
 * are always stripped. `renderRowAction` may add buttons per row.
 */
export default function ResourceTable({
  items = [],
  columns = [],
  loading = false,
  emptyText = "No records to display.",
  caption = "Records",
  onSelect,
  renderRowAction,
}) {
  const safeColumns = columns.filter(
    (key) => !SENSITIVE_KEY.test(key) && items.some((item) => item?.[key] !== undefined),
  );

  const head = {
    cells: [
      ...safeColumns.map((key) => ({
        key,
        content: key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase()),
        isSortable: true,
        shouldTruncate: true,
      })),
      ...(onSelect || renderRowAction ? [{ key: "__actions", content: "Actions" }] : []),
    ],
  };

  const rows = items.map((item, index) => ({
    key: String(item?.id || item?.reference || index),
    cells: [
      ...safeColumns.map((key) => {
        if (key.toLowerCase() === "status" || key.toLowerCase().endsWith("status")) {
          const raw = item?.[key];
          return {
            key: String(raw ?? ""),
            content: <StatusBadge status={raw} />,
          };
        }
        return {
          key: displayValue(item, key),
          content: <Text size="small">{displayValue(item, key)}</Text>,
        };
      }),
      ...(onSelect || renderRowAction
        ? [{
            key: "__actions",
            content: (
              <>
                {onSelect ? (
                  <Button appearance="subtle" onClick={() => onSelect(item)}>View</Button>
                ) : null}
                {renderRowAction ? renderRowAction(item) : null}
              </>
            ),
          }]
        : []),
    ],
  }));

  if (!safeColumns.length) {
    return (
      <Box xcss={softPanelStyles}>
        <Text color="color.text.subtle">
          {loading
            ? "Loading records…"
            : items.length > 0
              ? "Records were returned, but their fields are not in this view's allowlist."
              : emptyText}
        </Text>
      </Box>
    );
  }

  return (
    <DynamicTable
      caption={caption}
      head={head}
      rows={rows}
      rowsPerPage={8}
      isLoading={loading}
      emptyView={emptyText}
      isFixedSize
    />
  );
}
