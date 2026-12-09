export function assertFileSize(
  sizeBytes: number,
  maximumBytes: number,
  minimumBytes = 1,
): void {
  if (
    !Number.isSafeInteger(sizeBytes) ||
    sizeBytes < minimumBytes ||
    sizeBytes > maximumBytes
  ) {
    throw new Error("File size is outside the permitted range");
  }
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    throw new Error("Invalid file size");
  }

  if (bytes < 1024) return `${bytes} B`;

  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;

  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }

  return `${value.toFixed(1)} ${units[unit]}`;
}
