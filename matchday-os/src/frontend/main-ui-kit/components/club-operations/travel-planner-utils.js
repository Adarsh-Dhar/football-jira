// Pure helpers for fixture-scoped travel planning. Kept separate from
// the React panel so the matching rules can be unit-tested without a
// Forge runtime.

const DAY_MS = 24 * 60 * 60 * 1000;

function normId(value) {
  if (value === null || value === undefined) return "";
  return String(value);
}

function tripFixtureId(trip) {
  return normId(trip?.fixtureId ?? trip?.fixture_id);
}

/**
 * A trip belongs to a fixture when it is formally linked via
 * `fixtureId` (the `logi_trips.fixture_id` column). Trips without a
 * formal link fall back to INFERENCE: departure within four days
 * before kickoff (or one day after) or a title/destination naming the
 * opponent. The UI labels inferred matches so users know the link is
 * heuristic rather than authoritative.
 */
export function tripMatchesFixture(trip, fixture) {
  if (!fixture) return true;
  const linkedId = tripFixtureId(trip);
  if (linkedId) {
    return linkedId === normId(fixture.id);
  }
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

/** True when the trip carries an explicit fixture link at all. */
export function tripHasFixtureLink(trip) {
  return tripFixtureId(trip) !== "";
}

function recordTripId(record) {
  return normId(record?.tripId ?? record?.trip_id);
}

/**
 * Applies fixture scope to trips and every child record that belongs
 * to a trip. When a fixture id is selected but the fixture object has
 * not loaded yet, fixtureScoped is true and fixture is null: the result
 * is intentionally empty rather than silently falling back to every
 * club trip.
 */
export function scopeTravelItems(
  { trips = [], disruptions = [], documents = [] } = {},
  { fixture = null, fixtureScoped = false } = {},
) {
  if (!fixtureScoped) {
    return { trips, disruptions, documents, tripIds: new Set() };
  }
  const scopedTrips = fixture
    ? trips.filter((trip) => tripMatchesFixture(trip, fixture))
    : [];
  const tripIds = new Set(scopedTrips.map((trip) => normId(trip.id)));
  return {
    trips: scopedTrips,
    disruptions: disruptions.filter((item) => tripIds.has(recordTripId(item))),
    documents: documents.filter((item) => tripIds.has(recordTripId(item))),
    tripIds,
  };
}
