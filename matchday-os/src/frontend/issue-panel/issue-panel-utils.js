const KEY = /^[A-Z][A-Z0-9]+-\d+$/;

export function issueKeyFromContext(context) {
  const key = context?.extension?.issue?.key;
  return typeof key === "string" && KEY.test(key) ? key : "";
}

/** "Opponent · kickoff" for the assigned observation fixture. */
export function fixtureLabel(fixture) {
  if (!fixture || typeof fixture !== "object") return "";
  const opponent = fixture.opponent ? String(fixture.opponent) : "";
  const kickoff = fixture.kickoffAt ? String(fixture.kickoffAt) : "";
  if (opponent && kickoff) return `${opponent} · ${kickoff}`;
  return opponent || kickoff;
}

export function panelState(error) {
  if (!error) return "ready";
  if (error.status === 404) return "unlinked";
  if (error.status === 401 || error.status === 403) return "denied";
  if (error.status === 502 || error.status === 503) return "error";
  return "error";
}
