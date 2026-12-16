import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { Panel, formatDate, safeText, useApiList } from "../shared/ui";

const TRAVEL = "/modules/travel-logistics-management";

/**
 * TravelPlanner is the travel dashboard panel: upcoming and active
 * trips with their disruption count, plus documents expiring soon.
 */
export default function TravelPlanner() {
  const trips = useApiList(`${TRAVEL}/trips`, { pageSize: 100 });
  const disruptions = useApiList(`${TRAVEL}/disruptions`, { pageSize: 100 });
  const documents = useApiList(`${TRAVEL}/travel-documents`, { pageSize: 100 });

  const active = trips.items.filter((t) =>
    ["planning", "confirmed", "in_progress"].includes(t.status),
  );
  const openDisruptions = disruptions.items.filter((d) =>
    ["open", "mitigating"].includes(d.status),
  );
  const pendingDocs = documents.items.filter((d) => d.status === "pending");

  return (
    <Panel title="Travel planner" subtitle="Upcoming trips, disruptions and documents.">
      <Stack space="space.100">
        <Inline shouldWrap space="space.200">
          <Metric label="Active trips" value={active.length} />
          <Metric label="Open disruptions" value={openDisruptions.length} />
          <Metric label="Docs pending" value={pendingDocs.length} />
        </Inline>
        {active.slice(0, 6).map((trip) => (
          <Inline key={trip.id} space="space.100" alignBlock="center">
            <Text size="small">
              {safeText(trip.title || "", 60)} · {safeText(trip.destination || "", 40)} ·{" "}
              {safeText(trip.status || "", 20)}
              {trip.departsAt ? ` · ${formatDate(trip.departsAt)}` : ""}
            </Text>
          </Inline>
        ))}
        {openDisruptions.slice(0, 4).map((d) => (
          <Text key={d.id} size="small" color="color.text.danger">
            Disruption: {safeText(d.description || d.title || "", 100)} ·{" "}
            {safeText(d.status || "", 20)}
          </Text>
        ))}
      </Stack>
    </Panel>
  );
}

function Metric({ label, value }) {
  return (
    <Stack space="space.050">
      <Text size="small" color="color.text.subtle">{label}</Text>
      <Text weight="semibold">{value}</Text>
    </Stack>
  );
}
