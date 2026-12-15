import React from "react";
import { Box, Inline, Stack, Text, xcss } from "@forge/react";

import StatusBadge from "./StatusBadge";

const panelStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderRadius: "border.radius",
  padding: "space.150",
});

function formatTimestamp(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/**
 * ActivityTimeline renders a record's lifecycle events (status
 * changes, approvals, updates) as a compact vertical list. Feed it
 * the array returned by the backend audit/activity endpoint; when no
 * endpoint exists for a resource the caller can pass the record's own
 * createdAt/updatedAt timestamps as a two-entry timeline.
 */
export default function ActivityTimeline({ events = [], emptyText = "No activity recorded yet." }) {
  if (!events.length) {
    return <Text color="color.text.subtle" size="small">{emptyText}</Text>;
  }

  return (
    <Stack space="space.100">
      {events.slice(0, 20).map((event, index) => (
        <Box key={event.id || index} xcss={panelStyles}>
          <Stack space="space.050">
            <Inline spread="space-between" alignBlock="center">
              <Text weight="semibold" size="small">
                {event.title || event.action || event.eventType || "Update"}
              </Text>
              {event.status ? <StatusBadge status={event.status} /> : null}
            </Inline>
            <Text color="color.text.subtle" size="small">
              {formatTimestamp(event.occurredAt || event.createdAt || event.at)}
              {event.actorName ? ` · ${event.actorName}` : ""}
            </Text>
            {event.description ? (
              <Text size="small" color="color.text.subtle">{event.description}</Text>
            ) : null}
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}
