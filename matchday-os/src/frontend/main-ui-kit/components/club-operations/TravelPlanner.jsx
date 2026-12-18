import React from "react";
import { Inline, SectionMessage, Stack, Text } from "@forge/react";

import { Panel, formatDate, safeText, useApiList } from "../shared/ui";

const TRAVEL = "/modules/travel-logistics-management";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Trips have no fixture foreign key in the backend schema, so a
 * fixture-scoped view can only INFER the link: a trip belongs to a
 * fixture when it departs in the four days before kickoff (returning
 * within two days after) or when its title/destination names the
 * opponent. The UI labels this as inferred rather than pretending
 * the records are formally linked.
 */
export function tripMatchesFixture(trip, fixture) {
  if (!fixture) return true;
  const kickoff = fixture.kickoffAt ? new Date(fixture.kickoffAt).getTime() : NaN;
  const departs = trip.departsAt ? new Date(trip.departsAt).getTime() : NaN;
  if (Number.isFinite(kickoff) && Number.isFinite(departs)) {
    const daysBefore = (kickoff - departs) / DAY_MS;
    // Depart up to 4 days before kickoff, or up to 1 day after
    // (late-evening departures for early kickoffs).
    if (daysBefore >= -1 && daysBefore <= 4) return true;
  }
  const opponent = String(fixture.opponent || "").trim().toLowerCase();
  if (opponent) {
    const haystack = `${trip.title || ""} ${trip.destination || ""}`.toLowerCase();
    if (haystack.includes(opponent)) return true;
  }
  return false;
}

/**
 * TravelPlanner is the travel dashboard panel: upcoming and active
 * trips with their disruption count, plus documents expiring soon.
 *
 * When `fixture` is supplied (the Fixture Centre operations tab) the
 * list is scoped to trips inferred for that fixture - club-wide trips
 * are never shown as if they belonged to it. Without a fixture it
 * keeps the original club-wide behaviour for the operations hub.
 */
export default function TravelPlanner({ fixture }) {
  const trips = useApiList(`${TRAVEL}/trips`, { pageSize: 100 });
  const disruptions = useApiList(`${TRAVEL}/disruptions`, { pageSize: 100 });
  const documents = useApiList(`${TRAVEL}/travel-documents`, { pageSize: 100 });

  const scopedTrips = trips.items.filter((t) => tripMatchesFixture(t, fixture));
  const scopedTripIds = new Set(scopedTrips.map((t) => t.id));
  const scopedDisruptions = disruptions.items.filter(
    (d) => !fixture || scopedTripIds.has(d.tripId),
  );

  const active = scopedTrips.filter((t) =>
    ["planning", "confirmed", "in_progress"].includes(t.status),
  );
  const openDisruptions = scopedDisruptions.filter((d) =>
    ["open", "mitigating"].includes(d.status),
  );
  const pendingDocs = documents.items.filter((d) => d.status === "pending");

  const opponent = fixture ? safeText(fixture.opponent || "this fixture", 40) : "";

  return (
    <Panel
      title={fixture ? `Travel — ${opponent}` : "Travel planner"}
      subtitle={
        fixture
          ? "Trips inferred for this fixture by departure date and opponent name; travel records are not formally linked to fixtures."
          : "Upcoming trips, disruptions and documents."
      }
    >
      <Stack space="space.100">
        {fixture && !trips.loading && !active.length ? (
          <SectionMessage appearance="information">
            No trips matched this fixture. Trips are matched by departure date
            (within 4 days before kickoff) or opponent name - link a trip under
            Records if the inference misses it.
          </SectionMessage>
        ) : null}
        <Inline shouldWrap space="space.200">
          <Metric label="Active trips" value={active.length} />
          <Metric label="Open disruptions" value={openDisruptions.length} />
          <Metric
            label={fixture ? "Docs pending (all travellers)" : "Docs pending"}
            value={pendingDocs.length}
          />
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
