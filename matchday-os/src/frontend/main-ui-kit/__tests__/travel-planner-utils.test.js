import { describe, expect, it } from "vitest";

import { scopeTravelItems, tripMatchesFixture } from "../components/club-operations/travel-planner-utils";

const fixture = {
  id: "fix-1",
  opponent: "Rovers",
  kickoffAt: "2026-01-10T15:00:00Z",
};

describe("travel fixture scope", () => {
  it("keeps every record club-wide when no fixture is selected", () => {
    const result = scopeTravelItems(
      {
        trips: [{ id: "t1" }, { id: "t2" }],
        disruptions: [{ id: "d1", tripId: "t1" }],
        documents: [{ id: "doc1", tripId: "t2" }],
      },
      { fixtureScoped: false },
    );
    expect(result.trips).toHaveLength(2);
    expect(result.disruptions).toHaveLength(1);
    expect(result.documents).toHaveLength(1);
  });

  it("scopes trips plus disruptions and documents to the selected fixture", () => {
    const result = scopeTravelItems(
      {
        trips: [
          { id: "match-trip", title: "Rovers away", departsAt: "2026-01-09T10:00:00Z" },
          { id: "other-trip", title: "Tour", departsAt: "2026-03-01T10:00:00Z" },
        ],
        disruptions: [
          { id: "d-match", tripId: "match-trip", status: "open" },
          { id: "d-other", tripId: "other-trip", status: "open" },
        ],
        documents: [
          { id: "doc-match", tripId: "match-trip", status: "pending" },
          { id: "doc-other", tripId: "other-trip", status: "pending" },
        ],
      },
      { fixture, fixtureScoped: true },
    );
    expect(result.trips.map((t) => t.id)).toEqual(["match-trip"]);
    expect(result.disruptions.map((d) => d.id)).toEqual(["d-match"]);
    expect(result.documents.map((d) => d.id)).toEqual(["doc-match"]);
  });

  it("returns no travel records while a selected fixture is still loading", () => {
    const result = scopeTravelItems(
      {
        trips: [{ id: "t1" }],
        disruptions: [{ id: "d1", tripId: "t1" }],
        documents: [{ id: "doc1", tripId: "t1" }],
      },
      { fixture: null, fixtureScoped: true },
    );
    expect(result.trips).toEqual([]);
    expect(result.disruptions).toEqual([]);
    expect(result.documents).toEqual([]);
  });

  it("prefers the formal fixtureId link over date/opponent inference", () => {
    const result = scopeTravelItems(
      {
        trips: [
          // Linked to this fixture even though the date is far away.
          { id: "linked", fixtureId: "fix-1", departsAt: "2026-06-01T10:00:00Z" },
          // Would infer a match but is formally linked elsewhere.
          { id: "other-fixture", fixtureId: "fix-2", title: "Rovers away", departsAt: "2026-01-09T10:00:00Z" },
          // No link: falls back to inference.
          { id: "inferred", title: "Rovers away", departsAt: "2026-01-09T10:00:00Z" },
        ],
      },
      { fixture, fixtureScoped: true },
    );
    expect(result.trips.map((t) => t.id)).toEqual(["linked", "inferred"]);
  });

  it("matches trips by opponent when dates are unavailable", () => {
    expect(
      tripMatchesFixture(
        { title: "Travel for Rovers", destination: "Away" },
        { opponent: "Rovers" },
      ),
    ).toBe(true);
    expect(
      tripMatchesFixture(
        { title: "Travel for City", destination: "Away" },
        { opponent: "Rovers" },
      ),
    ).toBe(false);
  });
});
