const KEY = /^[A-Z][A-Z0-9]+-\d+$/;

export function issueKeyFromContext(context) {
  const key = context?.extension?.issue?.key;
  return typeof key === "string" && KEY.test(key) ? key : "";
}

/** Reads the previous/new kickoff out of a change event's details. */
export function kickoffLines(details) {
  const d = details && typeof details === "object" ? details : {};
  const prev = d.previousKickoffAt || d.previousKickoff || d.from;
  const next = d.newKickoffAt || d.newKickoff || d.to;
  const lines = [];
  if (prev) lines.push({ label: "Original kickoff", value: String(prev) });
  if (next) lines.push({ label: "Revised kickoff", value: String(next) });
  return lines;
}

export function panelState(error) {
  if (!error) return "ready";
  if (error.status === 404) return "unlinked";
  if (error.status === 401 || error.status === 403) return "denied";
  return "error";
}
