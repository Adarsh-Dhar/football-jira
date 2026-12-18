import React from "react";
import { Inline, SectionMessage, Stack, Text } from "@forge/react";

import { Panel, formatDate, safeText, useApiList } from "../shared/ui";
import { scopeTravelItems, tripHasFixtureLink } from "./travel-planner-utils";

const TRAVEL = "/modules/travel-logistics-management";

/**
 * TravelPlanner is the travel dashboard panel: upcoming and active
 * trips with their disruption count, plus documents expiring soon.
 *
 * When `fixtureId`/`fixture` is supplied (the Fixture Centre operations
 * tab) the list is scoped to trips formally linked via `fixtureId`,
 * with date/opponent inference only for unlinked trips - club-wide
 * trips are never shown as if they belonged to it. The scope stays
 * empty while the fixture object is still loading. Without a fixture it
 * keeps the original club-wide behaviour for the operations hub.
 */
export default function TravelPlanner({ fixture, fixtureId, fixtureLoading = false }) {
  const trips = useApiList(`${TRAVEL}/trips`, { pageSize: 100 });
  const disruptions = useApiList(`${TRAVEL}/disruptions`, { pageSize: 100 });
  const documents = useApiList(`${TRAVEL}/travel-documents`, { pageSize: 100 });

  const fixtureScoped = Boolean(fixtureId || fixture);
  const scoped = scopeTravelItems(
    {
      trips: trips.items,
      disruptions: disruptions.items,
      documents: documents.items,
    },
    { fixture, fixtureScoped },
  );

  const active = scoped.trips.filter((t) =>
    ["planning", "confirmed", "in_progress"].includes(t.status),
  );
  const openDisruptions = scoped.disruptions.filter((d) =>
    ["open", "mitigating"].includes(d.status),
  );
  const pendingDocs = scoped.documents.filter((d) => d.status === "pending");

  const opponent = fixture ? safeText(fixture.opponent || "this fixture", 40) : "selected fixture";
  const waitingForFixture = fixtureScoped && !fixture && fixtureLoading;
  const fixtureMissing = fixtureScoped && !fixture && !fixtureLoading;

  return (
    <Panel
      title={fixtureScoped ? `Travel — ${opponent}` : "Travel planner"}
      subtitle={
        fixture
          ? "Trips formally linked to this fixture, plus inferred matches by departure date and opponent name for unlinked trips."
          : fixtureScoped
            ? fixtureLoading
              ? "Fixture context is still loading; travel records are hidden until the selected fixture is known."
              : "The selected fixture could not be found; fixture travel cannot be inferred."
            : "Upcoming trips, disruptions and documents."
      }
    >
      <Stack space="space.100">
        {waitingForFixture ? (
          <SectionMessage appearance="information">
            Waiting for the selected fixture before showing travel records.
          </SectionMessage>
        ) : null}
        {fixtureMissing ? (
          <SectionMessage appearance="warning">
            The selected fixture could not be found, so no fixture travel is shown.
          </SectionMessage>
        ) : null}
        {fixture && !trips.loading && !active.length ? (
          <SectionMessage appearance="information">
            No trips are linked to or inferred for this fixture. Link a trip
            to the fixture when creating it, or under Records if needed.
          </SectionMessage>
        ) : null}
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
              {tripHasFixtureLink(trip) ? " · linked" : " · inferred"}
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
