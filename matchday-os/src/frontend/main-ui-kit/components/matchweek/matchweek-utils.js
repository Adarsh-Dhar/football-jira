/**
 * Pure helpers for the matchweek workspace, kept UI-free so they
 * can be unit-tested without the Forge bridge.
 */

/**
 * Pending approvals relevant to the selected fixture/matchweek.
 * Approvals carry their origin in sourceModule/sourceRef and an
 * optional payload snapshot. Relevance is decided by matching the
 * fixture or matchweek id against the source reference and payload
 * fields - a blanket sourceModule match would surface EVERY
 * fixture-module approval (squad sheets, other fixtures) here.
 * sourceRef may be a bare uuid or "<entity>:<uuid>", so both the
 * full value and its uuid tail are compared.
 */
export function approvalRelevant(a, fixtureId, matchweekId) {
  const ids = [fixtureId, matchweekId].filter(Boolean);
  if (ids.length === 0) return false;
  const refs = [
    a.sourceRef,
    a.payload?.fixtureId,
    a.payload?.matchweekId,
    a.payload?.fixture_id,
    a.payload?.matchweek_id,
    a.payload?.id,
  ];
  return refs.some((ref) => {
    if (typeof ref !== "string" || ref.length === 0) return false;
    const tail = ref.includes(":") ? ref.slice(ref.lastIndexOf(":") + 1) : ref;
    return ids.includes(ref) || ids.includes(tail);
  });
}

/** Squads that count toward matchday readiness: starters + subs. */
export function isMatchdaySquadMember(row) {
  const classification =
    row?.classification ??
    (row?.status === "excluded"
      ? "excluded"
      : row?.status === "bench"
        ? "reserve"
        : row?.role
          ? "starter"
          : "substitute");
  return ["starter", "substitute"].includes(classification);
}
