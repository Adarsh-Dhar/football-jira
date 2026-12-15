import React from "react";
import { Box, Heading, Stack, Text, xcss } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";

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

function safeText(value, max = 60) {
  if (value === null || value === undefined || value === "") return "—";
  const text = String(value);
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
}

/**
 * UpcomingFixtures lists the next fixtures from the dashboard payload,
 * ordered by kick-off time where available.
 */
export default function UpcomingFixtures({ dashboard = {} }) {
  const fixtures = dashboard.fixtures?.available ? dashboard.fixtures.items || [] : [];

  const upcoming = fixtures
    .filter((fixture) => !["played", "cancelled"].includes(String(fixture.status || "").toLowerCase()))
    .sort((a, b) => {
      const at = a.kickoffAt || a.startsAt || "";
      const bt = b.kickoffAt || b.startsAt || "";
      return String(at).localeCompare(String(bt));
    })
    .slice(0, 6);

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Heading as="h3">Upcoming fixtures</Heading>
        {!dashboard.fixtures?.available ? (
          <Text color="color.text.subtle" size="small">Fixture data is not accessible for this account.</Text>
        ) : upcoming.length === 0 ? (
          <Text color="color.text.subtle" size="small">No upcoming fixtures scheduled.</Text>
        ) : (
          upcoming.map((fixture, index) => (
            <Box key={fixture.id || index} xcss={softPanelStyles}>
              <Stack space="space.050">
                <Text weight="semibold">
                  {safeText(fixture.opponent || fixture.title || fixture.competitionName, 48)}
                </Text>
                <Text size="small" color="color.text.subtle">
                  {[fixture.homeAway, fixture.venue, formatDate(fixture.kickoffAt || fixture.startsAt)].filter(Boolean).join(" · ")}
                </Text>
                {fixture.status ? <StatusBadge status={fixture.status} /> : null}
              </Stack>
            </Box>
          ))
        )}
      </Stack>
    </Box>
  );
}
