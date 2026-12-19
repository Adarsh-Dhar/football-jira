// Pure helpers for the SCOUT DESK Players workspace: search and
// filtering, profile summary lines and the scouting history timeline.
// No React/Forge imports so they are unit-testable.

const lower = (value) => String(value ?? "").trim().toLowerCase();

/**
 * Display name for a recruit target. The API resolves `playerName`
 * to the linked squad player's full name (falling back to `title`),
 * so it wins when present; `title` is the player name entered on the
 * target itself.
 */
export function targetName(target = {}) {
  return target.playerName || target.name || target.title || "";
}

/** Distinct, sorted, non-empty values of a field (case-insensitive unique). */
export function distinctValues(items = [], key) {
  const seen = new Map();
  for (const item of items) {
    const raw = String(item?.[key] ?? "").trim();
    if (raw && !seen.has(raw.toLowerCase())) seen.set(raw.toLowerCase(), raw);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

/**
 * Applies the Players search and filters. `stageOf` resolves the
 * effective (possibly derived) stage so the status filter matches
 * what the board shows. Empty criteria match everything.
 */
export function filterPlayers(items = [], { search = "", position = "", club = "", stage = "all" } = {}, stageOf = (t) => t?.status) {
  const needle = lower(search);
  return items.filter((t) => {
    if (needle) {
      const hay = [targetName(t), t.title, t.nationality, t.currentClub, t.currentLeague, t.position].map(lower).join(" ");
      if (!hay.includes(needle)) return false;
    }
    if (position && lower(t.position) !== lower(position)) return false;
    if (club && lower(t.currentClub) !== lower(club)) return false;
    if (stage !== "all" && stageOf(t) !== stage) return false;
    return true;
  });
}

/** True when any filter narrows the list. */
export function hasActiveFilters({ search = "", position = "", club = "", stage = "all" } = {}) {
  return Boolean(lower(search) || position || club || stage !== "all");
}

/** Whole years between a YYYY-MM-DD date of birth and `today`. */
export function ageFromDob(dob, today = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dob || ""));
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let age = today.getUTCFullYear() - y;
  const before = today.getUTCMonth() + 1 < mo || (today.getUTCMonth() + 1 === mo && today.getUTCDate() < d);
  if (before) age -= 1;
  return age >= 0 && age < 100 ? age : null;
}

const FOOT_LABEL = { left: "Left", right: "Right", both: "Both" };

/** Label/value rows for the profile card; blank fields are omitted. */
export function profileDetails(target = {}, today = new Date()) {
  const age = ageFromDob(target.dateOfBirth, today);
  const rows = [
    ["Date of birth", target.dateOfBirth ? `${target.dateOfBirth}${age !== null ? ` (${age})` : ""}` : ""],
    ["Nationality", target.nationality],
    ["Preferred foot", FOOT_LABEL[target.preferredFoot] || ""],
    ["Height", target.heightCm ? `${target.heightCm} cm` : ""],
    ["Current league", target.currentLeague],
  ];
  return rows.filter(([, value]) => value).map(([label, value]) => ({ label, value }));
}

/** http(s) only: guards the rendered profile/source link. */
export function safeProfileUrl(url) {
  const text = String(url || "").trim();
  return /^https?:\/\/[^\s]+$/i.test(text) ? text : "";
}

const stamp = (value) => {
  const t = Date.parse(value);
  return Number.isNaN(t) ? 0 : t;
};

/**
 * Builds the scouting history for one player from records that are
 * already linked to the target: assignments, reports, trials,
 * due diligence and medical requests. Newest first. Medical entries
 * carry no detail text (confidential).
 */
export function buildHistory({ assignments = [], reports = [], trials = [], dueDiligence = [], medical = [] } = {}) {
  const entries = [
    ...assignments.map((r) => ({ kind: "Assignment", id: r.id, at: r.createdAt || r.dueOn, title: r.title, detail: [r.scoutName, r.dueOn ? `due ${String(r.dueOn).slice(0, 10)}` : ""].filter(Boolean).join(" · "), status: r.status })),
    ...reports.map((r) => ({ kind: "Report", id: r.id, at: r.createdAt, title: r.title, detail: r.summary || "", status: r.status })),
    ...trials.map((r) => ({ kind: "Trial", id: r.id, at: r.startsOn || r.createdAt, title: r.title, detail: "", status: r.status })),
    ...dueDiligence.map((r) => ({ kind: "Due diligence", id: r.id, at: r.createdAt, title: r.title, detail: "", status: r.status })),
    ...medical.map((r) => ({ kind: "Medical request", id: r.id, at: r.scheduledAt || r.createdAt, title: "Medical request", detail: "", status: r.status })),
  ];
  return entries.sort((a, b) => stamp(b.at) - stamp(a.at));
}
