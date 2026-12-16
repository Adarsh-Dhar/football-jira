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
 * File-type validation for document uploads. UI Kit has no file
 * picker, so the "file" arrives as pasted content plus metadata;
 * this checks the declared name/type against the allowlist before
 * anything is posted. Returns { error } or { warning } - warnings
 * are surfaced but do not block (the backend remains authoritative
 * on size and storage).
 */
export const ALLOWED_UPLOAD_EXTENSIONS = [
  ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp",
  ".txt", ".csv", ".md", ".json",
  ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".mp4", ".mov", ".mp3", ".wav",
];

const ALLOWED_UPLOAD_TYPES = [
  "application/pdf",
  "image/",
  "text/",
  "application/json",
  "application/msword",
  "application/vnd.",
  "audio/",
  "video/",
  "application/octet-stream",
];

export function validateUploadMeta({ fileName, contentType, dataBase64Len }) {
  const name = String(fileName || "").toLowerCase();
  const ext = name.includes(".") ? name.slice(name.lastIndexOf(".")) : "";
  if (ext && !ALLOWED_UPLOAD_EXTENSIONS.includes(ext)) {
    return {
      error: `File type "${ext}" is not supported. Allowed: ${ALLOWED_UPLOAD_EXTENSIONS.join(", ")}`,
    };
  }
  const type = String(contentType || "").toLowerCase();
  if (type && !ALLOWED_UPLOAD_TYPES.some((t) => type.startsWith(t))) {
    return { error: `Content type "${contentType}" is not supported.` };
  }
  // Rough decoded-size estimate from base64 length (~4/3 ratio).
  const estimated = dataBase64Len ? Math.floor((dataBase64Len * 3) / 4) : 0;
  if (estimated > 8 * 1024 * 1024) {
    return { error: "File is too large (8 MiB maximum)" };
  }
  return { warning: "" };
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
