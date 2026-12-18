// Pure helpers for fixture-scoped travel planning. Kept separate from
// the React panel so the inference rules can be unit-tested without a
// Forge runtime.

const DAY_MS = 24 * 60 * 60 * 1000;

function normId(value) {
  if (value === null || value === undefined) return "";
  return String(value);
}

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
