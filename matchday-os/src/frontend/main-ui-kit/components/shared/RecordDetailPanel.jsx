import React from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";

import ActivityTimeline from "./ActivityTimeline";
import StatusBadge from "./StatusBadge";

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

const SENSITIVE_KEY = /(secret|token|password|email|phone|address|dateOfBirth|birthDate|diagnos|clinical|medicalNote|treatmentNote|counsell|counsel|grievance|safeguard|whistle|bank|salary|wage|contractValue|financialDetail|private|guardian|contact|ipAddress|signature|payload|rawBody|documentUrl|downloadUrl)/i;

// Keys that carry lifecycle timestamps and are surfaced through the
// activity timeline rather than as plain fields.
const LIFECYCLE_KEY = /^(createdAt|updatedAt|deletedAt|submittedAt|approvedAt|decidedAt|closedAt)$/i;

function formatValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return Number.isFinite(value) ? value.toLocaleString() : "—";
  if (Array.isArray(value)) {
    const scalars = value.filter((item) => item === null || typeof item !== "object");
    return scalars.length === value.length && scalars.length
      ? scalars.map((item) => String(item)).join(", ")
      : `${value.length} item${value.length === 1 ? "" : "s"}`;
  }
  if (typeof value === "object") {
    try {
      return JSON.stringify(value).slice(0, 120);
    } catch {
      return "—";
    }
  }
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

// Builds a minimal timeline from the record's own lifecycle
// timestamps. Modules without a dedicated history endpoint still get
// a useful "created / last updated" trail.
function lifecycleEvents(record) {
  const events = [];
  if (record.createdAt) {
    events.push({ title: "Record created", occurredAt: record.createdAt });
  }
  if (record.updatedAt && record.updatedAt !== record.createdAt) {
    events.push({ title: "Record updated", occurredAt: record.updatedAt });
  }
  for (const key of ["submittedAt", "approvedAt", "decidedAt", "closedAt"]) {
    if (record[key]) {
      events.push({
        title: key.replace(/At$/, "").replace(/([A-Z])/g, " $1"),
        occurredAt: record[key],
        status: record.status,
      });
    }
  }
  if (Array.isArray(record.history)) {
    for (const entry of record.history.slice(0, 20)) {
      events.push({
        title: entry.action || entry.eventType || entry.title || "Update",
        occurredAt: entry.occurredAt || entry.createdAt || entry.at,
        actorName: entry.actorName,
        description: entry.description || entry.reason,
        status: entry.status,
      });
    }
  }
  return events.sort((a, b) => new Date(b.occurredAt || 0) - new Date(a.occurredAt || 0));
}

/**
 * RecordDetailPanel shows the safe, non-sensitive fields of a single
 * record, its lifecycle activity and any workflow actions the page
 * supplies via `children`. Optional `onEdit`, `onPrevious` and
 * `onNext` wire the panel into the page's edit form and record
 * navigation.
 */
export default function RecordDetailPanel({
  record,
  title = "Record details",
  onClose,
  onEdit,
  canEdit = false,
  onPrevious,
  onNext,
  hasPrevious = false,
  hasNext = false,
  children,
}) {
  if (!record) return null;

  const entries = Object.entries(record)
    .filter(([key, value]) =>
      !SENSITIVE_KEY.test(key) &&
      !LIFECYCLE_KEY.test(key) &&
      value !== undefined &&
      key !== "history",
    )
    .slice(0, 30);

  const events = lifecycleEvents(record);

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h3">{title}</Heading>
          <Inline space="space.050">
            {onPrevious ? (
              <Button appearance="subtle" isDisabled={!hasPrevious} onClick={onPrevious}>
                ← Prev
              </Button>
            ) : null}
            {onNext ? (
              <Button appearance="subtle" isDisabled={!hasNext} onClick={onNext}>
                Next →
              </Button>
            ) : null}
            {canEdit && onEdit ? (
              <Button appearance="subtle" onClick={onEdit}>Edit</Button>
            ) : null}
            <Button appearance="subtle" onClick={onClose}>Close</Button>
          </Inline>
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
        {events.length ? (
          <Box xcss={softPanelStyles}>
            <Stack space="space.100">
              <Text weight="semibold" size="small">Activity</Text>
              <ActivityTimeline events={events} />
            </Stack>
          </Box>
        ) : null}
        {children}
      </Stack>
    </Box>
  );
}
