export function formatDuration(
  totalSeconds: number,
): string {
  if (
    !Number.isFinite(totalSeconds) ||
    totalSeconds < 0
  ) {
    throw new Error("Duration must be non-negative");
  }

  const seconds = Math.floor(totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }

  return `${remainingSeconds}s`;
}

export function minutesToSeconds(minutes: number): number {
  if (!Number.isFinite(minutes) || minutes < 0) {
    throw new Error("minutes must be non-negative");
  }

  return Math.round(minutes * 60);
}

export function secondsToMinutes(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new Error("seconds must be non-negative");
  }

  return seconds / 60;
}
