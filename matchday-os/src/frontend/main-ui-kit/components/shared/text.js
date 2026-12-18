/**
 * Pure display helpers shared by the dedicated screens. Kept free of
 * @forge/react and @forge/bridge imports so they can be unit tested
 * outside the Atlassian product runtime.
 */

/**
 * Eligibility failures carry their reasons in
 * `response.details.blockers` / `.warnings` (objects with a
 * `message`) and `.unchecked` (plain strings). Without surfacing
 * them the UI only says "Player is not eligible", leaving the
 * manager unable to tell why a selection cannot be approved.
 */
function eligibilityDetailMessages(details) {
  if (!details || typeof details !== "object") return [];
  const messages = [];
  for (const key of ["blockers", "warnings"]) {
    const list = details[key];
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const message =
        typeof item === "string" ? item : item?.message;
      if (message) messages.push(String(message));
    }
  }
  const unchecked = details.unchecked;
  if (Array.isArray(unchecked)) {
    for (const item of unchecked) {
      if (typeof item === "string" && item) messages.push(item);
    }
  }
  return messages;
}

export function normaliseError(error) {
  if (error?.status === 401) return "Your Forge session could not be verified.";
  if (error?.status === 403) return "You do not have permission to access this data.";
  if (error?.status === 404) return "This backend resource is not available.";
  if (error?.status >= 500) return "The backend encountered an error.";
  const base = error?.message || "An unexpected error occurred.";
  const details = eligibilityDetailMessages(error?.response?.details);
  if (details.length === 0) return base;
  const shown = details.slice(0, 4);
  const suffix = details.length > shown.length
    ? `${shown.join(" ")} (+${details.length - shown.length} more)`
    : shown.join(" ");
  return `${base} ${suffix}`;
}

export function safeText(value, max = 80) {
  if (value === null || value === undefined || value === "") return "—";
  const text = String(value);
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function capitalize(value) {
  const text = String(value ?? "");
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

export function formatDate(value) {
  if (!value) return "—";
  const text = String(value);
  const iso = text.includes("T") ? text : `${text}T00:00:00`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return safeText(text, 30);
  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
}
