export function normalizeWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function capitalize(value: string): string {
  const normalized = normalizeWhitespace(value);

  if (!normalized) return "";

  return normalized.charAt(0).toUpperCase() +
    normalized.slice(1);
}

export function truncate(
  value: string,
  maximumLength: number,
  suffix = "…",
): string {
  if (
    !Number.isInteger(maximumLength) ||
    maximumLength < 0
  ) {
    throw new Error("maximumLength must be non-negative");
  }

  if (value.length <= maximumLength) return value;

  if (maximumLength <= suffix.length) {
    return suffix.slice(0, maximumLength);
  }

  return value.slice(0, maximumLength - suffix.length) +
    suffix;
}
