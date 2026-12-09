export function sanitizeFileName(
  input: string,
  maximumLength = 120,
): string {
  const cleaned = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\/\\?%*:|"<>]/g, "-")
    .replace(/[\x00-\x1f\x7f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, maximumLength);

  return cleaned || "document";
}

export function getSafeExtension(
  fileName: string,
): string {
  const lastDot = fileName.lastIndexOf(".");

  if (lastDot <= 0) return "";

  const extension = fileName
    .slice(lastDot + 1)
    .toLowerCase();

  return /^[a-z0-9]{1,10}$/.test(extension)
    ? extension
    : "";
}
