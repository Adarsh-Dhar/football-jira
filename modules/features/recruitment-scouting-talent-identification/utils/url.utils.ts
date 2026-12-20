// External video URL policy for the scouting video library.
//
// SCOUT DESK stores authorised external links only - it never
// scrapes or downloads third-party video. URLs must be HTTPS and
// point at an explicitly allowed provider domain; loopback,
// private-network and non-HTTP schemes are always rejected.

const DEFAULT_ALLOWED_HOSTS = [
  "drive.google.com",
  "docs.google.com",
  "youtube.com",
  "www.youtube.com",
  "youtu.be",
  "vimeo.com",
  "player.vimeo.com",
];

function allowedHosts(): string[] {
  const extra = (process.env.SCOUT_VIDEO_ALLOWED_DOMAINS ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return [...DEFAULT_ALLOWED_HOSTS, ...extra];
}

function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::1" ||
    host === "[::1]"
  ) {
    return true;
  }
  // IPv4 private / loopback / link-local ranges.
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  // IPv6 unique-local / link-local.
  if (host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")) {
    return true;
  }
  return false;
}

/**
 * Returns null when the URL is acceptable, otherwise a human-readable
 * rejection reason.
 */
export function videoUrlError(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return "The video URL is not a valid URL";
  }
  if (parsed.protocol !== "https:") {
    return "Video URLs must use HTTPS";
  }
  const host = parsed.hostname.toLowerCase();
  if (isPrivateOrLocalHost(host)) {
    return "Video URLs must not point at local or private addresses";
  }
  const allowed = allowedHosts();
  const ok = allowed.some(
    (domain) => host === domain || host.endsWith(`.${domain}`),
  );
  if (!ok) {
    return `Video host "${host}" is not an approved provider`;
  }
  return null;
}

export function isAllowedVideoUrl(url: string): boolean {
  return videoUrlError(url) === null;
}
