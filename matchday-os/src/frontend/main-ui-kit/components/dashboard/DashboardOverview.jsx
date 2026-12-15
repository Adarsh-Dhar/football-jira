import React from "react";
import { Box, Heading, Inline, Lozenge, Stack, Text, xcss } from "@forge/react";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

/**
 * DashboardOverview renders the club-wide KPI strip for the
 * Management screen: squad size, injuries, fixtures, suspensions and
 * pending decisions sourced from the command-centre dashboard data.
 * Counts of "—" mean that source was unavailable for this account.
 */
export default function DashboardOverview({ dashboard = {} }) {
  const available = (key) => dashboard[key]?.available === true;
  const total = (key) => (available(key) ? dashboard[key].meta?.total ?? dashboard[key].items?.length ?? 0 : null);

  const cards = [
    { label: "Squad players", value: total("players"), note: "First-team squad records" },
    { label: "Open injuries", value: total("injuries"), note: "Injury & rehabilitation cases" },
    { label: "Upcoming fixtures", value: total("fixtures"), note: "Fixture & matchweek records" },
    { label: "Suspensions", value: total("suspensions"), note: "Eligibility records" },
    { label: "Training sessions", value: total("sessions"), note: "Coaching & training" },
    { label: "Departments", value: total("departments"), note: "Club organisation" },
  ];

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h3">Club overview</Heading>
          <Lozenge appearance="information">Command centre</Lozenge>
        </Inline>
        <Inline shouldWrap space="space.150">
          {cards.map((card) => (
            <Box key={card.label} xcss={panelStyles}>
              <Stack space="space.050">
                <Text color="color.text.subtle" size="small" weight="semibold">{card.label}</Text>
                <Heading as="h4">{card.value === null ? "—" : card.value}</Heading>
                <Text color="color.text.subtle" size="small">{card.note}</Text>
              </Stack>
            </Box>
          ))}
        </Inline>
      </Stack>
    </Box>
  );
}
