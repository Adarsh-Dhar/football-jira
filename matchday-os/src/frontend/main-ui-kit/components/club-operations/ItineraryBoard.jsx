import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";

const TRAVEL = "/modules/travel-logistics-management";

/**
 * ItineraryBoard shows published and draft itineraries grouped by
 * their trip, giving operations a single view of who travels where.
 */
export default function ItineraryBoard() {
  const itineraries = useApiList(`${TRAVEL}/itineraries`, { pageSize: 100 });
  const trips = useApiList(`${TRAVEL}/trips`, { pageSize: 100 });

  const tripTitle = (id) =>
    trips.items.find((t) => t.id === id)?.title || safeText(id || "", 12);

  const published = itineraries.items.filter((i) => i.status === "published");
  const drafts = itineraries.items.filter((i) => i.status !== "published");

  return (
    <Panel title="Itinerary board" subtitle="Travel itineraries by trip.">
      <Stack space="space.100">
        <Text size="small" color="color.text.subtle">
          {published.length} published · {drafts.length} draft
        </Text>
        {[...published, ...drafts].slice(0, 12).map((itinerary) => (
          <Inline key={itinerary.id} space="space.100" alignBlock="center">
            <Text size="small">
              {safeText(itinerary.title || "", 60)} · {tripTitle(itinerary.tripId)} ·{" "}
              {safeText(itinerary.status || "", 20)}
            </Text>
          </Inline>
        ))}
        {itineraries.items.length === 0 && !itineraries.loading ? (
          <Text size="small" color="color.text.subtle">No itineraries yet.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
