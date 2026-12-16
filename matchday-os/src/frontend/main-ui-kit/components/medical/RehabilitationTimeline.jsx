import React, { useMemo } from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import { formatDate, safeText, softPanelStyles } from "../shared/ui";

/**
 * RehabilitationTimeline renders the complete injury lifecycle as a
 * single chronological feed: assessments, treatment plans, rehab
 * plans, rehab sessions, milestones, return-to-training stages and
 * clearance decisions, all merged and sorted by date.
 */
export default function RehabilitationTimeline({ events = [] }) {
  const sorted = useMemo(
    () =>
      [...events]
        .filter((e) => e && e.at)
        .sort((a, b) => String(a.at).localeCompare(String(b.at))),
    [events],
  );

  if (sorted.length === 0) {
    return (
      <Box xcss={softPanelStyles}>
        <Text color="color.text.subtle" size="small">
          No lifecycle events recorded yet for this injury.
        </Text>
      </Box>
    );
  }

  return (
    <Stack space="space.100">
      {sorted.map((event, index) => (
        <Box key={`${event.kind}-${event.id ?? index}`} xcss={softPanelStyles}>
          <Stack space="space.050">
            <Text size="small" weight="semibold">
              {safeText(event.label, 120)}
            </Text>
            <Inline space="space.100" alignBlock="center">
              <Text size="small" color="color.text.subtle">
                {event.kindLabel} · {formatDate(event.at)}
              </Text>
              {event.status ? <StatusBadge status={event.status} /> : null}
            </Inline>
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}
