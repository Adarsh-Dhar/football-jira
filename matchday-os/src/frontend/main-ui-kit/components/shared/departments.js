// Display names for the operational departments used by the
// fixture-change impact workflow. Action plans carry a short
// `departmentKey`; affected-module records carry the backend
// `moduleKey` slug. Both resolve to the same five departments so
// the UI never shows internal module identifiers.

const DEPARTMENT_LABELS = {
  travel: "Travel",
  facilities: "Facilities",
  "kit-equipment": "Kit & equipment",
  "match-administration": "Match administration",
  communications: "Communications",
};

// Ordered list of the departments the impact engine can raise
// action plans for - used by the Jira staff-mapping settings panel.
export const IMPACT_DEPARTMENTS = Object.keys(DEPARTMENT_LABELS).map((key) => ({
  key,
  label: DEPARTMENT_LABELS[key],
}));

const MODULE_KEY_LABELS = {
  "travel-logistics-management": "Travel",
  "travel-accommodation-relocation": "Travel",
  "facilities-infrastructure-maintenance": "Facilities",
  "kit-equipment-management": "Kit & equipment",
  "match-officials-competition-administration": "Match administration",
  "communication-internal-collaboration": "Communications",
  "media-communications-management": "Communications",
};

function humanize(slug) {
  return String(slug || "")
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Label for an action plan's department_key. */
export function departmentLabel(departmentKey) {
  if (!departmentKey) return "";
  return DEPARTMENT_LABELS[departmentKey] ?? humanize(departmentKey);
}

/** Label for an affected-module record's moduleKey slug. */
export function moduleLabel(moduleKey) {
  if (!moduleKey) return "";
  return MODULE_KEY_LABELS[moduleKey] ?? humanize(moduleKey);
}

// Matchweek departmental sign-off keys (backend
// MATCHWEEK_SIGNOFF_DEPARTMENTS). These are readiness
// attestations - a different concern from the impact engine's
// follow-up department owners above, but both resolve to
// display names here so the UI speaks one department language.
const SIGNOFF_DEPARTMENT_LABELS = {
  medical: "Medical",
  tactical: "Tactical",
  travel: "Travel",
  security: "Security",
  operations: "Operations",
};

/** Label for a matchweek sign-off department key. */
export function signoffDepartmentLabel(department) {
  if (!department) return "";
  return SIGNOFF_DEPARTMENT_LABELS[department] ?? humanize(department);
}
