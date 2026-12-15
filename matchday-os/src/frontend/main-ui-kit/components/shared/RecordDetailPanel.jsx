import React from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";

import StatusBadge from "./StatusBadge";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const SENSITIVE_KEY = /(secret|token|password|email|phone|address|dateOfBirth|birthDate|diagnos|clinical|medicalNote|treatmentNote|counsell|counsel|grievance|safeguard|whistle|bank|salary|wage|contractValue|financialDetail|private|guardian|contact|ipAddress|signature|payload|rawBody|documentUrl|downloadUrl)/i;

function formatValue(value) {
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
  return text.length > 120 ? `${text.slice(0, 119)}…` : text;
}

/**
 * RecordDetailPanel shows the safe, non-sensitive fields of a single
 * record plus any workflow actions the page supplies via `children`.
 */
export default function RecordDetailPanel({ record, title = "Record details", onClose, children }) {
  if (!record) return null;

  const entries = Object.entries(record)
    .filter(([key, value]) => !SENSITIVE_KEY.test(key) && value !== undefined && typeof value !== "object")
    .slice(0, 30);

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h3">{title}</Heading>
          <Button appearance="subtle" onClick={onClose}>Close</Button>
        </Inline>
        {entries.map(([key, value]) => (
          <Inline key={key} spread="space-between" alignBlock="start">
            <Text color="color.text.subtle" size="small">
              {key.replace(/([A-Z])/g, " $1")}
            </Text>
            {key.toLowerCase().endsWith("status") ? (
              <StatusBadge status={value} />
            ) : (
              <Text size="small" weight="medium">{formatValue(value)}</Text>
            )}
          </Inline>
        ))}
        {children}
      </Stack>
    </Box>
  );
}
