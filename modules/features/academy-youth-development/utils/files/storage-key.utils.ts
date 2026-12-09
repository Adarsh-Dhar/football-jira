import { randomUUID } from "node:crypto";
import { getSafeExtension } from "./file-name.utils.ts";

function safeSegment(value: string): string {
  const cleaned = value
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 80);

  if (!cleaned) {
    throw new Error("Invalid storage key segment");
  }

  return cleaned;
}

/**
 * Use opaque random object names.
 * Do not put player names, dates of birth or other personal
 * information in storage keys.
 */
export function createStorageKey(input: {
  clubId: string;
  category: string;
  originalFileName: string;
}): string {
  const clubId = safeSegment(input.clubId);
  const category = safeSegment(input.category);
  const extension = getSafeExtension(
    input.originalFileName,
  );

  const suffix = extension ? `.${extension}` : "";

  return [
    clubId,
    category,
    `${randomUUID()}${suffix}`,
  ].join("/");
}
