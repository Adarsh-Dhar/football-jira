/**
 * Pure helpers for SharedOpsWorkspace. Kept dependency-free so
 * they can be unit-tested under the node vitest environment
 * (no DOM, no Forge bridge).
 */

export const DOCUMENT_CLASSIFICATIONS = [
  "public",
  "internal",
  "confidential",
  "restricted",
];

/** Client-side cap matching the backend's 8 MiB decoded limit. */
export const MAX_UPLOAD_BASE64_CHARS = 11_500_000;

export const UNFINISHED_TASK_STATUSES = [
  "open",
  "in_progress",
  "blocked",
];

/** Parse a YYYY-MM-DD (or datetime-local) input into an ISO string. */
export function toIso(value) {
  if (!value) return null;
  const d = new Date(value.length === 10 ? `${value}T09:00:00` : value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Human label for a club member row returned by /shared/tasks/members. */
export function memberLabel(member) {
  const who =
    member.accountId || member.userId?.slice(0, 8) || "member";
  const roles =
    Array.isArray(member.roles) && member.roles.length
      ? ` (${member.roles.slice(0, 2).join(", ")})`
      : "";
  return `${who}${roles}`;
}

/** True when a task is past its due date and still unfinished. */
export function isOverdue(task, today) {
  return Boolean(
    task.dueOn &&
      task.dueOn < today &&
      UNFINISHED_TASK_STATUSES.includes(task.status),
  );
}

export function formatBytes(size) {
  if (size === null || size === undefined) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

/** UTF-8 safe base64 encoding for plain-text uploads. */
export function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

/**
 * Shared upload payload builder. Forge UI Kit has no file picker,
 * so bytes arrive either as pasted base64 or as plain text the
 * client encodes before posting.
 */
export function buildUploadBody(fields) {
  const raw = (fields.data || "").trim();
  if (!raw) return { error: "File content is required" };
  const dataBase64 = fields.plainText
    ? encodeBase64(raw)
    : raw.replace(/\s+/g, "");
  if (dataBase64.length > MAX_UPLOAD_BASE64_CHARS) {
    return { error: "File is too large (8 MiB decoded maximum)" };
  }
  return {
    body: {
      title: fields.title.trim(),
      fileName: fields.fileName.trim() || "file",
      category: fields.category.trim() || undefined,
      classification: fields.classification || undefined,
      contentType: fields.contentType.trim() || undefined,
      dataBase64,
    },
  };
}
