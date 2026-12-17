/**
 * Pure display helpers shared by the dedicated screens. Kept free of
 * @forge/react and @forge/bridge imports so they can be unit tested
 * outside the Atlassian product runtime.
 */

export function normaliseError(error) {
  if (error?.status === 401) return "Your Forge session could not be verified.";
  if (error?.status === 403) return "You do not have permission to access this data.";
  if (error?.status === 404) return "This backend resource is not available.";
  if (error?.status >= 500) return "The backend encountered an error.";
  return error?.message || "An unexpected error occurred.";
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
