// Structured create/edit form definitions for the dedicated screens.
//
// Each definition mirrors fields that already exist on the backend
// request schemas (verified against modules/features/*/schemas). Field
// types: text, number, date, datetime-local, time, textarea, select
// (static options), entity (dropdown loaded from a backend list
// endpoint) and json (free-form JSON object for record-typed fields).
//
// `entity` fields render a dropdown populated from a real list
// endpoint so users never copy UUIDs by hand. `labelKey` picks the
// display field; `labelTemplate` (e.g. "{title} · {fixtureName}")
// composes a label from several record fields. `idKey` names the
// record property holding the referenced id when editing.
//
// `build` converts raw form values into the JSON body POSTed to
// createPath (or PATCHed to updatePath in edit mode). `fromRecord`
// optionally maps a stored record back onto form values for editing;
// when absent a default mapper is used.

const PLAYER = {
  module: "squad-player-coordination",
  resource: "players",
  labelKey: "fullName",
  idKey: "playerId",
};
const STAFF = {
  module: "staff-management-human-resources",
  resource: "staff",
  labelKey: "fullName",
  idKey: "staffId",
};
const FIXTURE = {
  module: "fixture-matchweek-manager",
  resource: "fixtures",
  labelTemplate: "{competitionName} · {opponent}",
  idKey: "fixtureId",
  // The fixtures list endpoint accepts a `search` query parameter.
  searchParam: "search",
};
const COMPETITION = {
  module: "fixture-matchweek-manager",
  resource: "competitions",
  labelKey: "name",
  idKey: "competitionId",
  searchParam: "search",
};
const DEPARTMENT = {
  module: "department-management",
  resource: "departments",
  labelKey: "name",
  idKey: "departmentId",
};
const SQUAD = {
  module: "squad-player-coordination",
  resource: "squads",
  labelKey: "name",
  idKey: "squadId",
};
const MATCHWEEK = {
  module: "fixture-matchweek-manager",
  resource: "matchweeks",
  labelKey: "label",
  idKey: "matchweekId",
};
const SESSION = {
  module: "coaching-training-management",
  resource: "sessions",
  labelTemplate: "{title} · {sessionDate}",
  idKey: "sessionId",
};
const GAME_PLAN = {
  module: "tactical-strategy-decision-management",
  resource: "game-plans",
  labelKey: "title",
  idKey: "gamePlanId",
  searchParam: "search",
};
const CONTRACT = {
  module: "contracts-transfers-registration",
  resource: "contracts",
  labelKey: "title",
  idKey: "contractId",
};
const BUDGET = {
  module: "finance-budgets-club-expenditure",
  resource: "budgets",
  labelKey: "name",
  idKey: "budgetId",
};
const SUPPLIER = {
  module: "finance-budgets-club-expenditure",
  resource: "suppliers",
  labelKey: "name",
  idKey: "supplierId",
};
const TRIP = {
  module: "travel-logistics-management",
  resource: "trips",
  labelKey: "title",
  idKey: "tripId",
};
const MATCHDAY_PLAN = {
  module: "matchday-operations-incident-centre",
  resource: "matchday-plans",
  labelKey: "title",
  idKey: "planId",
};
const FACILITY = {
  module: "facilities-infrastructure-maintenance",
  resource: "facilities",
  labelKey: "name",
  idKey: "facilityId",
};
const KIT_ITEM = {
  module: "kit-equipment-management",
  resource: "items",
  labelKey: "name",
  idKey: "itemId",
};
const INJURY = {
  module: "injury-management-rehabilitation",
  resource: "injuries",
  labelTemplate: "{playerName} · {occurredOn}",
  idKey: "injuryId",
};
const REHAB_PLAN = {
  module: "injury-management-rehabilitation",
  resource: "rehab-plans",
  labelKey: "title",
  idKey: "rehabPlanId",
};
const SUSPENSION = {
  module: "suspension-player-eligibility-management",
  resource: "suspensions",
  labelTemplate: "{playerName} · {competition}",
  idKey: "suspensionId",
};
const DISCIPLINE_INCIDENT = {
  module: "player-discipline-fines-behaviour-management",
  resource: "incidents",
  labelTemplate: "{playerName} · {occurredAt}",
  idKey: "incidentId",
};
const DISCIPLINE_SANCTION = {
  module: "player-discipline-fines-behaviour-management",
  resource: "sanctions",
  labelTemplate: "{playerName} · {sanctionType}",
  idKey: "sanctionId",
};
const DISCIPLINE_CATEGORY = {
  module: "player-discipline-fines-behaviour-management",
  resource: "categories",
  labelKey: "name",
  idKey: "categoryId",
};
const RECRUITMENT_TARGET = {
  module: "recruitment-scouting-talent-identification",
  resource: "targets",
  labelKey: "title",
  idKey: "targetId",
};
const RECRUITMENT_ASSIGNMENT = {
  module: "recruitment-scouting-talent-identification",
  resource: "scouting-assignments",
  labelKey: "title",
  idKey: "assignmentId",
};
const SEASON = {
  module: "season-planning-long-term-strategy",
  resource: "seasons",
  labelKey: "title",
  idKey: "seasonId",
};
const ACCOMMODATION = {
  module: "travel-accommodation-relocation",
  resource: "accommodations",
  labelKey: "name",
  idKey: "accommodationId",
};
const FITNESS_TEST = {
  module: "player-performance-sports-science",
  resource: "fitness-tests",
  labelKey: "testName",
  idKey: "testId",
};
const ACADEMY_TEAM = {
  module: "academy-youth-development",
  resource: "teams",
  labelTemplate: "{name} · {ageGroup}",
  idKey: "teamId",
};

function text(name, label, extra = {}) {
  return { name, label, type: "text", ...extra };
}
function area(name, label, extra = {}) {
  return { name, label, type: "textarea", ...extra };
}
function num(name, label, extra = {}) {
  return { name, label, type: "number", ...extra };
}
function day(name, label, extra = {}) {
  return { name, label, type: "date", ...extra };
}
function moment(name, label, extra = {}) {
  return { name, label, type: "datetime-local", ...extra };
}
function entityField(name, label, entity, extra = {}) {
  return { name, label, type: "entity", entity, ...extra };
}
function jsonField(name, label, extra = {}) {
  return { name, label, type: "json", ...extra };
}
function selectField(name, label, options, extra = {}) {
  return { name, label, type: "select", options, ...extra };
}
// Non-input heading used to group fields inside one form. It carries
// no value and is never validated or sent to the backend.
function section(name, label, description) {
  return { name, label, type: "section", ...(description ? { description } : {}) };
}
const RATING_OPTIONS = Array.from({ length: 10 }, (_, i) => ({
  label: String(i + 1),
  value: String(i + 1),
}));
function ratingField(name, label) {
  return selectField(name, `${label} (1-10)`, RATING_OPTIONS);
}

function parseJson(value, fieldLabel) {
  if (value === "" || value === undefined || value === null) return undefined;
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${fieldLabel} must be valid JSON.`);
  }
}

function opt(values, key) {
  return values[key] !== "" && values[key] !== undefined && values[key] !== null
    ? values[key]
    : undefined;
}

// SCOUT DESK player profile (recruit_targets). Shared by the Add
// player and Edit player forms so both send the same payload shape.
const TARGET_PROFILE_FIELDS = [
  text("title", "Player name", { required: true }),
  text("position", "Position"),
  text("currentClub", "Current club"),
  text("currentLeague", "Current league"),
  day("dateOfBirth", "Date of birth"),
  text("nationality", "Nationality"),
  selectField("preferredFoot", "Preferred foot", [
    { label: "Left", value: "left" },
    { label: "Right", value: "right" },
    { label: "Both", value: "both" },
  ]),
  num("heightCm", "Height (cm)"),
  text("profileUrl", "Profile / source URL", { placeholder: "https://" }),
  text("providerRef", "Provider reference"),
];

function buildTargetProfile(values) {
  const body = { title: values.title.trim() };
  for (const key of ["position", "currentClub", "currentLeague", "nationality", "profileUrl", "providerRef"]) {
    if (opt(values, key) && String(values[key]).trim()) body[key] = String(values[key]).trim();
  }
  if (opt(values, "dateOfBirth")) body.dateOfBirth = values.dateOfBirth;
  if (opt(values, "preferredFoot")) body.preferredFoot = values.preferredFoot;
  if (opt(values, "heightCm") !== undefined) {
    const height = Number(values.heightCm);
    if (!Number.isInteger(height) || height < 100 || height > 250) {
      throw new Error("Height must be a whole number between 100 and 250 cm.");
    }
    body.heightCm = height;
  }
  if (body.profileUrl && !/^https?:\/\//i.test(body.profileUrl)) {
    throw new Error("Profile / source URL must start with http:// or https://.");
  }
  return body;
}

export const FORM_DEFINITIONS = {
  // ------------------------------------------------------------------
  // Squad
  // ------------------------------------------------------------------
  "player-create": {
    title: "New player",
    endpoint: { module: "squad-player-coordination", resource: "players" },
    fields: [
      text("fullName", "Full name", { required: true }),
      num("squadNumber", "Squad number"),
      text("position", "Position"),
      day("dateOfBirth", "Date of birth"),
      text("nationality", "Nationality"),
    ],
    build(values) {
      return {
        fullName: values.fullName.trim(),
        ...(opt(values, "squadNumber") !== undefined ? { squadNumber: Number(values.squadNumber) } : {}),
        ...(opt(values, "position") ? { position: values.position.trim() } : {}),
        ...(opt(values, "dateOfBirth") ? { dateOfBirth: values.dateOfBirth } : {}),
        ...(opt(values, "nationality") ? { nationality: values.nationality.trim() } : {}),
      };
    },
  },
  "squad-create": {
    title: "New squad",
    endpoint: { module: "squad-player-coordination", resource: "squads" },
    fields: [
      text("name", "Squad name", { required: true }),
      text("season", "Season", { required: true, placeholder: "e.g. 2026/27" }),
      text("squadType", "Squad type"),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        season: values.season.trim(),
        ...(opt(values, "squadType") ? { squadType: values.squadType.trim() } : {}),
      };
    },
  },
  "membership-create": {
    title: "New squad membership",
    endpoint: { module: "squad-player-coordination", resource: "memberships" },
    fields: [
      entityField("squadId", "Squad", SQUAD, { required: true }),
      entityField("playerId", "Player", PLAYER, { required: true }),
      day("joinedOn", "Joined on"),
    ],
    build(values) {
      return {
        squadId: values.squadId,
        playerId: values.playerId,
        ...(opt(values, "joinedOn") ? { joinedOn: values.joinedOn } : {}),
      };
    },
  },
  "availability-create": {
    title: "New availability record",
    endpoint: { module: "squad-player-coordination", resource: "availability" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      selectField("availabilityStatus", "Availability", [
        { label: "Available", value: "available" },
        { label: "Unavailable", value: "unavailable" },
        { label: "Restricted", value: "restricted" },
        { label: "Doubtful", value: "doubtful" },
      ], { required: true }),
      text("sourceModule", "Source module", { required: true, placeholder: "e.g. injury-management" }),
      day("effectiveFrom", "Effective from"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        availabilityStatus: values.availabilityStatus,
        sourceModule: values.sourceModule.trim(),
        ...(opt(values, "effectiveFrom") ? { effectiveFrom: values.effectiveFrom } : {}),
      };
    },
  },
  "selection-create": {
    title: "New selection",
    endpoint: { module: "squad-player-coordination", resource: "selections" },
    fields: [
      entityField("fixtureId", "Fixture", FIXTURE, { required: true }),
      entityField("playerId", "Player", PLAYER, { required: true }),
      selectField("selectionType", "Selection type", [
        { label: "Starter", value: "starter" },
        { label: "Substitute", value: "substitute" },
        { label: "Bench", value: "bench" },
        { label: "Reserve", value: "reserve" },
      ]),
    ],
    build(values) {
      return {
        fixtureId: values.fixtureId,
        playerId: values.playerId,
        ...(opt(values, "selectionType") ? { selectionType: values.selectionType.trim() } : {}),
      };
    },
  },
  "onboarding-task-create": {
    title: "New onboarding task",
    endpoint: { module: "squad-player-coordination", resource: "onboarding-tasks" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("department", "Department", { required: true }),
      text("title", "Task title", { required: true }),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        department: values.department.trim(),
        title: values.title.trim(),
      };
    },
  },

  // ------------------------------------------------------------------
  // Matchweek
  // ------------------------------------------------------------------
  "competition-create": {
    title: "New competition",
    endpoint: { module: "fixture-matchweek-manager", resource: "competitions" },
    fields: [
      text("name", "Competition name", { required: true }),
      text("season", "Season", { required: true, placeholder: "e.g. 2026/27" }),
      text("competitionType", "Competition type"),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        season: values.season.trim(),
        ...(opt(values, "competitionType") ? { competitionType: values.competitionType.trim() } : {}),
      };
    },
  },
  "fixture-create": {
    title: "New fixture",
    endpoint: { module: "fixture-matchweek-manager", resource: "fixtures" },
    fields: [
      entityField("competitionId", "Competition", COMPETITION),
      text("opponent", "Opponent", { required: true }),
      moment("kickoffAt", "Kick-off", { required: true }),
      text("venue", "Venue"),
      selectField("homeAway", "Home / away", [
        { label: "Home", value: "home" },
        { label: "Away", value: "away" },
      ], { required: true }),
    ],
    build(values) {
      const kickoffAt = values.kickoffAt ? new Date(values.kickoffAt).toISOString() : null;
      if (!kickoffAt) throw new Error("A valid kick-off date and time is required.");
      return {
        ...(values.competitionId ? { competitionId: values.competitionId } : {}),
        opponent: values.opponent.trim(),
        kickoffAt,
        ...(opt(values, "venue") ? { venue: values.venue.trim() } : {}),
        homeAway: values.homeAway,
      };
    },
  },
  "matchweek-create": {
    title: "New matchweek",
    endpoint: { module: "fixture-matchweek-manager", resource: "matchweeks" },
    fields: [
      text("label", "Matchweek label", { required: true, placeholder: "e.g. Matchweek 12" }),
      day("startsOn", "Starts on", { required: true }),
      day("endsOn", "Ends on", { required: true }),
    ],
    build(values) {
      return {
        label: values.label.trim(),
        startsOn: values.startsOn,
        endsOn: values.endsOn,
      };
    },
  },
  "matchweek-task-create": {
    title: "New matchweek task",
    endpoint: { module: "fixture-matchweek-manager", resource: "matchweek-tasks" },
    fields: [
      entityField("matchweekId", "Matchweek", MATCHWEEK, { required: true }),
      text("title", "Task title", { required: true }),
      entityField("departmentId", "Department", DEPARTMENT),
      moment("dueAt", "Due at"),
    ],
    build(values) {
      return {
        matchweekId: values.matchweekId,
        title: values.title.trim(),
        ...(values.departmentId ? { departmentId: values.departmentId } : {}),
        ...(opt(values, "dueAt") ? { dueAt: new Date(values.dueAt).toISOString() } : {}),
      };
    },
  },
  "kickoff-change-create": {
    title: "New kick-off change",
    endpoint: { module: "fixture-matchweek-manager", resource: "kickoff-changes" },
    fields: [
      entityField("fixtureId", "Fixture", FIXTURE, { required: true }),
      moment("previousKickoff", "Previous kick-off"),
      moment("newKickoff", "New kick-off", { required: true }),
      area("reason", "Reason"),
    ],
    build(values) {
      if (!values.newKickoff) throw new Error("A new kick-off time is required.");
      return {
        fixtureId: values.fixtureId,
        ...(opt(values, "previousKickoff") ? { previousKickoff: new Date(values.previousKickoff).toISOString() } : {}),
        newKickoff: new Date(values.newKickoff).toISOString(),
        ...(opt(values, "reason") ? { reason: values.reason.trim() } : {}),
      };
    },
  },
  "matchday-squad-create": {
    title: "New matchday squad entry",
    endpoint: { module: "fixture-matchweek-manager", resource: "matchday-squads" },
    fields: [
      entityField("fixtureId", "Fixture", FIXTURE, { required: true }),
      entityField("playerId", "Player", PLAYER, { required: true }),
      selectField("role", "Role", [
        { label: "Starting", value: "starting" },
        { label: "Bench", value: "bench" },
        { label: "Substitute", value: "substitute" },
      ]),
      selectField("status", "Status", [
        { label: "Selected", value: "selected" },
        { label: "Bench", value: "bench" },
        { label: "Excluded", value: "excluded" },
      ]),
    ],
    build(values) {
      return {
        fixtureId: values.fixtureId,
        playerId: values.playerId,
        ...(opt(values, "role") ? { role: values.role } : {}),
        ...(opt(values, "status") ? { status: values.status } : {}),
      };
    },
  },
  "match-report-create": {
    title: "New match report",
    endpoint: { module: "fixture-matchweek-manager", resource: "match-reports" },
    fields: [
      entityField("fixtureId", "Fixture", FIXTURE, { required: true }),
      text("score", "Score", { placeholder: "e.g. 2-1" }),
      area("summary", "Match summary"),
    ],
    build(values) {
      return {
        fixtureId: values.fixtureId,
        ...(opt(values, "score") ? { score: values.score.trim() } : {}),
        ...(opt(values, "summary") ? { summary: values.summary.trim() } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // Medical
  // ------------------------------------------------------------------
  "injury-create": {
    title: "New injury case",
    endpoint: { module: "injury-management-rehabilitation", resource: "injuries" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      day("occurredOn", "Occurred on", { required: true }),
      text("location", "Body location"),
      text("classificationRef", "Injury classification"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        occurredOn: values.occurredOn,
        ...(opt(values, "location") ? { location: values.location.trim() } : {}),
        ...(opt(values, "classificationRef") ? { classificationRef: values.classificationRef.trim() } : {}),
      };
    },
  },
  "clearance-create": {
    title: "New clearance",
    endpoint: { module: "injury-management-rehabilitation", resource: "clearances" },
    fields: [
      entityField("injuryId", "Injury", INJURY, { required: true }),
      entityField("playerId", "Player", PLAYER, { required: true }),
      day("clearedOn", "Cleared on"),
    ],
    build(values) {
      return {
        injuryId: values.injuryId,
        playerId: values.playerId,
        ...(opt(values, "clearedOn") ? { clearedOn: values.clearedOn } : {}),
      };
    },
  },
  "training-restriction-create": {
    title: "New training restriction",
    endpoint: { module: "injury-management-rehabilitation", resource: "training-restrictions" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      entityField("injuryId", "Injury", INJURY),
      text("permittedActivity", "Permitted activity", { required: true, placeholder: "e.g. light running only" }),
      day("effectiveFrom", "Effective from"),
      day("effectiveTo", "Effective to"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        ...(values.injuryId ? { injuryId: values.injuryId } : {}),
        permittedActivity: values.permittedActivity.trim(),
        ...(opt(values, "effectiveFrom") ? { effectiveFrom: values.effectiveFrom } : {}),
        ...(opt(values, "effectiveTo") ? { effectiveTo: values.effectiveTo } : {}),
      };
    },
  },
  "assessment-create": {
    title: "New assessment",
    endpoint: { module: "injury-management-rehabilitation", resource: "assessments" },
    fields: [
      entityField("injuryId", "Injury", INJURY, { required: true }),
      moment("scheduledAt", "Scheduled at", { required: true }),
      entityField("clinicianId", "Clinician", STAFF),
    ],
    build(values) {
      if (!values.scheduledAt) throw new Error("A scheduled date and time is required.");
      return {
        injuryId: values.injuryId,
        scheduledAt: new Date(values.scheduledAt).toISOString(),
        ...(values.clinicianId ? { clinicianId: values.clinicianId } : {}),
      };
    },
  },
  "treatment-plan-create": {
    title: "New treatment plan",
    endpoint: { module: "injury-management-rehabilitation", resource: "treatment-plans" },
    fields: [
      entityField("injuryId", "Injury", INJURY, { required: true }),
      text("planRef", "Plan reference"),
      entityField("ownerId", "Owner", STAFF),
    ],
    build(values) {
      return {
        injuryId: values.injuryId,
        ...(opt(values, "planRef") ? { planRef: values.planRef.trim() } : {}),
        ...(values.ownerId ? { ownerId: values.ownerId } : {}),
      };
    },
  },
  "rehab-plan-create": {
    title: "New rehabilitation plan",
    endpoint: { module: "injury-management-rehabilitation", resource: "rehab-plans" },
    fields: [
      entityField("injuryId", "Injury", INJURY, { required: true }),
      text("title", "Plan title", { required: true }),
      entityField("ownerId", "Owner", STAFF),
    ],
    build(values) {
      return {
        injuryId: values.injuryId,
        title: values.title.trim(),
        ...(values.ownerId ? { ownerId: values.ownerId } : {}),
      };
    },
  },
  "rehab-session-create": {
    title: "New rehabilitation session",
    endpoint: { module: "injury-management-rehabilitation", resource: "rehab-sessions" },
    fields: [
      entityField("rehabPlanId", "Rehabilitation plan", REHAB_PLAN, { required: true }),
      moment("scheduledAt", "Scheduled at", { required: true }),
    ],
    build(values) {
      if (!values.scheduledAt) throw new Error("A scheduled date and time is required.");
      return {
        rehabPlanId: values.rehabPlanId,
        scheduledAt: new Date(values.scheduledAt).toISOString(),
      };
    },
  },
  "milestone-create": {
    title: "New milestone",
    endpoint: { module: "injury-management-rehabilitation", resource: "milestones" },
    fields: [
      entityField("injuryId", "Injury", INJURY, { required: true }),
      text("title", "Milestone", { required: true }),
      day("targetOn", "Target date"),
    ],
    build(values) {
      return {
        injuryId: values.injuryId,
        title: values.title.trim(),
        ...(opt(values, "targetOn") ? { targetOn: values.targetOn } : {}),
      };
    },
  },
  "return-to-training-create": {
    title: "New return-to-training stage",
    endpoint: { module: "injury-management-rehabilitation", resource: "return-to-training" },
    fields: [
      entityField("injuryId", "Injury", INJURY, { required: true }),
      text("stage", "Stage", { required: true, placeholder: "e.g. light running, team training" }),
      day("plannedOn", "Planned on"),
    ],
    build(values) {
      return {
        injuryId: values.injuryId,
        stage: values.stage.trim(),
        ...(opt(values, "plannedOn") ? { plannedOn: values.plannedOn } : {}),
      };
    },
  },
  "medical-appointment-create": {
    title: "New medical appointment",
    endpoint: { module: "medical-performance-coordination", resource: "appointments" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("appointmentType", "Appointment type", { required: true }),
      moment("scheduledAt", "Scheduled at", { required: true }),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        appointmentType: values.appointmentType.trim(),
        scheduledAt: new Date(values.scheduledAt).toISOString(),
      };
    },
  },
  "clearance-request-create": {
    title: "New clearance request",
    endpoint: { module: "medical-performance-coordination", resource: "clearance-requests" },
    fields: [
      entityField("subjectId", "Player", PLAYER, { required: true }),
      text("requestType", "Request type", { required: true }),
      day("requestedOn", "Requested on"),
    ],
    build(values) {
      return {
        subjectId: values.subjectId,
        requestType: values.requestType.trim(),
        ...(opt(values, "requestedOn") ? { requestedOn: values.requestedOn } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // Eligibility
  // ------------------------------------------------------------------
  "card-event-create": {
    title: "New card event",
    endpoint: { module: "suspension-player-eligibility-management", resource: "card-events" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("competition", "Competition", { required: true }),
      text("cardType", "Card type", { required: true, placeholder: "e.g. yellow, red" }),
      entityField("fixtureId", "Fixture", FIXTURE),
      day("occurredOn", "Occurred on", { required: true }),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        competition: values.competition.trim(),
        cardType: values.cardType.trim(),
        ...(values.fixtureId ? { fixtureId: values.fixtureId } : {}),
        occurredOn: values.occurredOn,
      };
    },
  },
  "suspension-create": {
    title: "New suspension",
    endpoint: { module: "suspension-player-eligibility-management", resource: "suspensions" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("competition", "Competition", { required: true }),
      area("reason", "Reason", { required: true }),
      num("matchesBanned", "Matches banned", { required: true }),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        competition: values.competition.trim(),
        reason: values.reason.trim(),
        matchesBanned: Number(values.matchesBanned || 0),
      };
    },
  },
  "appeal-create": {
    title: "New appeal",
    endpoint: { module: "suspension-player-eligibility-management", resource: "appeals" },
    fields: [
      entityField("suspensionId", "Suspension", SUSPENSION, { required: true }),
      day("deadlineOn", "Deadline on"),
      day("filedOn", "Filed on"),
    ],
    build(values) {
      return {
        suspensionId: values.suspensionId,
        ...(opt(values, "deadlineOn") ? { deadlineOn: values.deadlineOn } : {}),
        ...(opt(values, "filedOn") ? { filedOn: values.filedOn } : {}),
      };
    },
  },
  "eligibility-check-create": {
    title: "New eligibility check",
    endpoint: { module: "suspension-player-eligibility-management", resource: "eligibility-checks" },
    fields: [
      entityField("fixtureId", "Fixture", FIXTURE, { required: true }),
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("result", "Result", { placeholder: "e.g. eligible, ineligible" }),
    ],
    build(values) {
      return {
        fixtureId: values.fixtureId,
        playerId: values.playerId,
        ...(opt(values, "result") ? { result: values.result.trim() } : {}),
      };
    },
  },

  "official-eligibility-check-create": {
    title: "New eligibility check",
    endpoint: { module: "match-officials-competition-administration", resource: "eligibility-checks" },
    fields: [
      entityField("fixtureId", "Fixture", FIXTURE, { required: true }),
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("result", "Result", { placeholder: "e.g. eligible, ineligible" }),
    ],
    build(values) {
      return {
        fixtureId: values.fixtureId,
        playerId: values.playerId,
        ...(opt(values, "result") ? { result: values.result.trim() } : {}),
      };
    },
  },
  "disciplinary-notice-create": {
    title: "New disciplinary notice",
    endpoint: { module: "match-officials-competition-administration", resource: "disciplinary-notices" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("noticeRef", "Notice reference", { required: true }),
      day("issuedOn", "Issued on"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        noticeRef: values.noticeRef.trim(),
        ...(opt(values, "issuedOn") ? { issuedOn: values.issuedOn } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // Training
  // ------------------------------------------------------------------
  "session-create": {
    title: "New training session",
    endpoint: { module: "coaching-training-management", resource: "sessions" },
    fields: [
      text("title", "Session title", { required: true }),
      day("sessionDate", "Session date", { required: true }),
      text("startTime", "Start time", { placeholder: "HH:MM" }),
      text("location", "Location"),
      area("focus", "Session focus"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        sessionDate: values.sessionDate,
        ...(opt(values, "startTime") ? { startTime: values.startTime.trim() } : {}),
        ...(opt(values, "location") ? { location: values.location.trim() } : {}),
        ...(opt(values, "focus") ? { focus: values.focus.trim() } : {}),
      };
    },
  },
  "session-plan-create": {
    title: "New session plan",
    endpoint: { module: "coaching-training-management", resource: "session-plans" },
    fields: [
      entityField("sessionId", "Session", SESSION, { required: true }),
      area("objectives", "Objectives"),
      jsonField("drills", "Drills (JSON array)", {
        placeholder: '[{"drillId":"…","order":1,"durationMinutes":15,"groupId":"…","coachingNotes":"…"}]',
      }),
    ],
    build(values) {
      const drills = parseJson(values.drills, "Drills");
      if (drills !== undefined && !Array.isArray(drills)) {
        throw new Error("Drills must be a JSON array of drill entries.");
      }
      return {
        sessionId: values.sessionId,
        ...(opt(values, "objectives") ? { objectives: values.objectives.trim() } : {}),
        ...(drills !== undefined ? { drills } : {}),
      };
    },
  },
  "drill-create": {
    title: "New drill",
    endpoint: { module: "coaching-training-management", resource: "drills" },
    fields: [
      text("name", "Drill name", { required: true }),
      text("category", "Category"),
      area("description", "Description"),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        ...(opt(values, "category") ? { category: values.category.trim() } : {}),
        ...(opt(values, "description") ? { description: values.description.trim() } : {}),
      };
    },
  },
  "attendance-create": {
    title: "New attendance record",
    endpoint: { module: "coaching-training-management", resource: "attendance" },
    fields: [
      entityField("sessionId", "Session", SESSION, { required: true }),
      entityField("playerId", "Player", PLAYER, { required: true }),
      selectField("status", "Status", [
        { label: "Expected", value: "expected" },
        { label: "Present", value: "present" },
        { label: "Absent", value: "absent" },
        { label: "Late", value: "late" },
        { label: "Excused", value: "excused" },
      ]),
      area("note", "Note"),
    ],
    build(values) {
      return {
        sessionId: values.sessionId,
        playerId: values.playerId,
        ...(opt(values, "status") ? { status: values.status } : {}),
        ...(opt(values, "note") ? { note: values.note.trim() } : {}),
      };
    },
  },
  "training-group-create": {
    title: "New training group",
    endpoint: { module: "coaching-training-management", resource: "training-groups" },
    fields: [
      text("name", "Group name", { required: true }),
      entityField("coachId", "Coach (staff)", STAFF),
      area("description", "Description"),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        ...(values.coachId ? { coachId: values.coachId } : {}),
        ...(opt(values, "description") ? { description: values.description.trim() } : {}),
      };
    },
  },
  "coach-assignment-create": {
    title: "New coach assignment",
    endpoint: { module: "coaching-training-management", resource: "coach-assignments" },
    fields: [
      entityField("sessionId", "Session", SESSION, { required: true }),
      entityField("coachId", "Coach (staff)", STAFF, { required: true }),
      text("role", "Role", { placeholder: "e.g. lead coach" }),
    ],
    build(values) {
      return {
        sessionId: values.sessionId,
        coachId: values.coachId,
        ...(opt(values, "role") ? { role: values.role.trim() } : {}),
      };
    },
  },
  "development-objective-create": {
    title: "New development objective",
    endpoint: { module: "coaching-training-management", resource: "development-objectives" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("objective", "Objective", { required: true }),
      day("reviewOn", "Review on"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        objective: values.objective.trim(),
        ...(opt(values, "reviewOn") ? { reviewOn: values.reviewOn } : {}),
      };
    },
  },
  "programme-create": {
    title: "New training programme",
    endpoint: { module: "coaching-training-management", resource: "training-programmes" },
    fields: [
      text("title", "Programme title", { required: true }),
      day("startOn", "Start on", { required: true }),
      day("endOn", "End on", { required: true }),
      text("matchweekRef", "Matchweek reference"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        startOn: values.startOn,
        endOn: values.endOn,
        ...(opt(values, "matchweekRef") ? { matchweekRef: values.matchweekRef.trim() } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // Tactics
  // ------------------------------------------------------------------
  "game-plan-create": {
    title: "New game plan",
    endpoint: { module: "tactical-strategy-decision-management", resource: "game-plans" },
    fields: [
      entityField("fixtureId", "Fixture", FIXTURE),
      text("title", "Plan title", { required: true }),
      text("formation", "Formation", { placeholder: "e.g. 4-3-3" }),
    ],
    build(values) {
      return {
        ...(values.fixtureId ? { fixtureId: values.fixtureId } : {}),
        title: values.title.trim(),
        ...(opt(values, "formation") ? { formation: values.formation.trim() } : {}),
      };
    },
  },
  "formation-create": {
    title: "New formation",
    endpoint: { module: "tactical-strategy-decision-management", resource: "formations" },
    fields: [
      text("name", "Formation name", { required: true, placeholder: "e.g. 4-3-3" }),
      text("structure", "Structure notes"),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        ...(opt(values, "structure") ? { structure: values.structure.trim() } : {}),
      };
    },
  },
  "lineup-create": {
    title: "New lineup",
    endpoint: { module: "tactical-strategy-decision-management", resource: "lineups" },
    fields: [
      entityField("gamePlanId", "Game plan", GAME_PLAN, { required: true }),
      jsonField("lineup", "Lineup (JSON object)", {
        required: true,
        placeholder: '{"starting": [{"playerId": "…", "position": "GK"}]}',
      }),
    ],
    build(values) {
      const lineup = parseJson(values.lineup, "Lineup");
      if (lineup === undefined) throw new Error("Lineup is required.");
      return { gamePlanId: values.gamePlanId, lineup };
    },
  },
  "opposition-analysis-create": {
    title: "New opposition analysis",
    endpoint: { module: "tactical-strategy-decision-management", resource: "opposition-analyses" },
    fields: [
      entityField("fixtureId", "Fixture", FIXTURE),
      text("opponent", "Opponent", { required: true }),
      area("summaryRef", "Analysis summary"),
    ],
    build(values) {
      return {
        ...(values.fixtureId ? { fixtureId: values.fixtureId } : {}),
        opponent: values.opponent.trim(),
        ...(opt(values, "summaryRef") ? { summaryRef: values.summaryRef.trim() } : {}),
      };
    },
  },
  "set-piece-create": {
    title: "New set piece",
    endpoint: { module: "tactical-strategy-decision-management", resource: "set-pieces" },
    fields: [
      text("name", "Set piece name", { required: true }),
      text("setPieceType", "Set piece type", { placeholder: "e.g. corner, free kick" }),
      text("diagramRef", "Diagram reference"),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        ...(opt(values, "setPieceType") ? { setPieceType: values.setPieceType.trim() } : {}),
        ...(opt(values, "diagramRef") ? { diagramRef: values.diagramRef.trim() } : {}),
      };
    },
  },
  "player-role-create": {
    title: "New player role",
    endpoint: { module: "tactical-strategy-decision-management", resource: "player-roles" },
    fields: [
      entityField("gamePlanId", "Game plan", GAME_PLAN, { required: true }),
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("role", "Tactical role", { required: true }),
    ],
    build(values) {
      return {
        gamePlanId: values.gamePlanId,
        playerId: values.playerId,
        role: values.role.trim(),
      };
    },
  },
  "video-session-create": {
    title: "New video session",
    endpoint: { module: "tactical-strategy-decision-management", resource: "video-sessions" },
    fields: [
      text("title", "Session title", { required: true }),
      moment("scheduledAt", "Scheduled at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "scheduledAt") ? { scheduledAt: new Date(values.scheduledAt).toISOString() } : {}),
      };
    },
  },
  "decision-create": {
    title: "New decision",
    endpoint: { module: "tactical-strategy-decision-management", resource: "decisions" },
    fields: [
      text("title", "Decision title", { required: true }),
      area("context", "Context"),
      day("decidedOn", "Decided on"),
      entityField("decisionMakerId", "Decision maker (staff)", STAFF),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "context") ? { context: values.context.trim() } : {}),
        ...(opt(values, "decidedOn") ? { decidedOn: values.decidedOn } : {}),
        ...(values.decisionMakerId ? { decisionMakerId: values.decisionMakerId } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // Performance
  // ------------------------------------------------------------------
  "training-load-create": {
    title: "New training load",
    endpoint: { module: "player-performance-sports-science", resource: "training-loads" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      day("loadDate", "Load date", { required: true }),
      num("loadValue", "Load value"),
      text("loadUnit", "Load unit", { placeholder: "e.g. AU, km" }),
      text("sourceRef", "Source reference"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        loadDate: values.loadDate,
        ...(opt(values, "loadValue") !== undefined && values.loadValue !== "" ? { loadValue: Number(values.loadValue) } : {}),
        ...(opt(values, "loadUnit") ? { loadUnit: values.loadUnit.trim() } : {}),
        ...(opt(values, "sourceRef") ? { sourceRef: values.sourceRef.trim() } : {}),
      };
    },
  },
  "workload-alert-create": {
    title: "New workload alert",
    endpoint: { module: "player-performance-sports-science", resource: "workload-alerts" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("alertType", "Alert type", { required: true }),
      moment("raisedAt", "Raised at"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        alertType: values.alertType.trim(),
        ...(opt(values, "raisedAt") ? { raisedAt: new Date(values.raisedAt).toISOString() } : {}),
      };
    },
  },
  "fitness-test-create": {
    title: "New fitness test",
    endpoint: { module: "player-performance-sports-science", resource: "fitness-tests" },
    fields: [
      text("testName", "Test name", { required: true }),
      day("scheduledOn", "Scheduled on"),
    ],
    build(values) {
      return {
        testName: values.testName.trim(),
        ...(opt(values, "scheduledOn") ? { scheduledOn: values.scheduledOn } : {}),
      };
    },
  },
  "recovery-activity-create": {
    title: "New recovery activity",
    endpoint: { module: "player-performance-sports-science", resource: "recovery-activities" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("activity", "Activity", { required: true, placeholder: "e.g. cold water immersion" }),
      moment("scheduledAt", "Scheduled at"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        activity: values.activity.trim(),
        ...(opt(values, "scheduledAt") ? { scheduledAt: new Date(values.scheduledAt).toISOString() } : {}),
      };
    },
  },
  "performance-objective-create": {
    title: "New performance objective",
    endpoint: { module: "player-performance-sports-science", resource: "objectives" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("title", "Objective", { required: true }),
      day("reviewOn", "Review on"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        title: values.title.trim(),
        ...(opt(values, "reviewOn") ? { reviewOn: values.reviewOn } : {}),
      };
    },
  },
  "review-meeting-create": {
    title: "New review meeting",
    endpoint: { module: "player-performance-sports-science", resource: "review-meetings" },
    fields: [
      entityField("playerId", "Player", PLAYER),
      day("meetingOn", "Meeting date", { required: true }),
      area("summary", "Summary"),
    ],
    build(values) {
      return {
        ...(values.playerId ? { playerId: values.playerId } : {}),
        meetingOn: values.meetingOn,
        ...(opt(values, "summary") ? { summary: values.summary.trim() } : {}),
      };
    },
  },
  "gps-import-create": {
    title: "New GPS import",
    endpoint: { module: "player-performance-sports-science", resource: "gps-imports" },
    fields: [
      text("source", "Data source", { required: true, placeholder: "e.g. STATSports, Catapult" }),
      text("sessionRef", "Session reference"),
      moment("importedAt", "Imported at"),
    ],
    build(values) {
      return {
        source: values.source.trim(),
        ...(opt(values, "sessionRef") ? { sessionRef: values.sessionRef.trim() } : {}),
        ...(opt(values, "importedAt") ? { importedAt: new Date(values.importedAt).toISOString() } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // Player relations / discipline / welfare
  // ------------------------------------------------------------------
  "pr-meeting-create": {
    title: "New player meeting",
    endpoint: { module: "player-relations-management", resource: "meetings" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("meetingType", "Meeting type", { required: true }),
      moment("scheduledAt", "Scheduled at", { required: true }),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        meetingType: values.meetingType.trim(),
        scheduledAt: new Date(values.scheduledAt).toISOString(),
      };
    },
  },
  "concern-create": {
    title: "New concern / request",
    endpoint: { module: "player-relations-management", resource: "concerns-requests" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      area("summary", "Summary", { required: true }),
    ],
    build(values) {
      return { playerId: values.playerId, summary: values.summary.trim() };
    },
  },
  "grievance-create": {
    title: "New grievance",
    endpoint: { module: "player-relations-management", resource: "grievances" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      area("summary", "Summary", { required: true }),
    ],
    build(values) {
      return { playerId: values.playerId, summary: values.summary.trim() };
    },
  },
  "discipline-incident-create": {
    title: "New discipline incident",
    endpoint: { module: "player-discipline-fines-behaviour-management", resource: "incidents" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      entityField("categoryId", "Category", DISCIPLINE_CATEGORY, { required: true }),
      day("occurredOn", "Occurred on", { required: true }),
      area("description", "Description"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        categoryId: values.categoryId,
        occurredOn: values.occurredOn,
        ...(opt(values, "description") ? { description: values.description.trim() } : {}),
      };
    },
  },
  "sanction-create": {
    title: "New sanction",
    endpoint: { module: "player-discipline-fines-behaviour-management", resource: "sanctions" },
    fields: [
      entityField("incidentId", "Incident", DISCIPLINE_INCIDENT, { required: true }),
      text("sanctionType", "Sanction type", { required: true }),
      num("proposedAmount", "Proposed amount"),
      text("currency", "Currency", { placeholder: "e.g. GBP" }),
    ],
    build(values) {
      return {
        incidentId: values.incidentId,
        sanctionType: values.sanctionType.trim(),
        ...(opt(values, "proposedAmount") !== undefined && values.proposedAmount !== "" ? { proposedAmount: Number(values.proposedAmount) } : {}),
        ...(opt(values, "currency") ? { currency: values.currency.trim() } : {}),
      };
    },
  },
  "discipline-appeal-create": {
    title: "New discipline appeal",
    endpoint: { module: "player-discipline-fines-behaviour-management", resource: "appeals" },
    fields: [
      entityField("sanctionId", "Sanction", DISCIPLINE_SANCTION, { required: true }),
      area("grounds", "Grounds", { required: true }),
    ],
    build(values) {
      return { sanctionId: values.sanctionId, grounds: values.grounds.trim() };
    },
  },
  "exemption-create": {
    title: "New exemption",
    endpoint: { module: "player-discipline-fines-behaviour-management", resource: "exemptions" },
    fields: [
      entityField("playerId", "Player", PLAYER),
      entityField("sanctionId", "Sanction", DISCIPLINE_SANCTION),
      text("reason", "Reason", { required: true }),
    ],
    build(values) {
      return {
        ...(values.playerId ? { playerId: values.playerId } : {}),
        ...(values.sanctionId ? { sanctionId: values.sanctionId } : {}),
        reason: values.reason.trim(),
      };
    },
  },
  "welfare-check-in-create": {
    title: "New welfare check-in",
    endpoint: { module: "player-welfare-personal-support", resource: "check-ins" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      moment("scheduledAt", "Scheduled at", { required: true }),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        scheduledAt: new Date(values.scheduledAt).toISOString(),
      };
    },
  },
  "support-request-create": {
    title: "New support request",
    endpoint: { module: "player-welfare-personal-support", resource: "support-requests" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("requestType", "Request type", { required: true }),
    ],
    build(values) {
      return { playerId: values.playerId, requestType: values.requestType.trim() };
    },
  },
  "pr-media-request-create": {
    title: "New media request",
    endpoint: { module: "player-pr-personal-branding-reputation", resource: "media-requests" },
    fields: [
      text("outlet", "Outlet", { required: true }),
      text("requestType", "Request type", { required: true }),
      moment("requestedFor", "Requested for"),
    ],
    build(values) {
      return {
        outlet: values.outlet.trim(),
        requestType: values.requestType.trim(),
        ...(opt(values, "requestedFor") ? { requestedFor: new Date(values.requestedFor).toISOString() } : {}),
      };
    },
  },
  "pr-content-create": {
    title: "New content calendar entry",
    endpoint: { module: "player-pr-personal-branding-reputation", resource: "content-calendar" },
    fields: [
      text("title", "Title", { required: true }),
      text("platform", "Platform", { required: true, placeholder: "e.g. instagram, website" }),
      moment("scheduledAt", "Scheduled at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        platform: values.platform.trim(),
        ...(opt(values, "scheduledAt") ? { scheduledAt: new Date(values.scheduledAt).toISOString() } : {}),
      };
    },
  },
  "reputation-incident-create": {
    title: "New reputation incident",
    endpoint: { module: "player-pr-personal-branding-reputation", resource: "reputation-incidents" },
    fields: [
      text("title", "Title", { required: true }),
      text("severity", "Severity"),
      moment("reportedAt", "Reported at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "severity") ? { severity: values.severity.trim() } : {}),
        ...(opt(values, "reportedAt") ? { reportedAt: new Date(values.reportedAt).toISOString() } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // Contracts & recruitment
  // ------------------------------------------------------------------
  "contract-create": {
    title: "New contract",
    endpoint: { module: "contracts-transfers-registration", resource: "contracts" },
    fields: [
      text("title", "Contract title", { required: true }),
      entityField("playerId", "Player", PLAYER),
      day("startsOn", "Starts on"),
      day("expiresOn", "Expires on"),
      text("documentKey", "Document reference"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.playerId ? { playerId: values.playerId } : {}),
        ...(opt(values, "startsOn") ? { startsOn: values.startsOn } : {}),
        ...(opt(values, "expiresOn") ? { expiresOn: values.expiresOn } : {}),
        ...(opt(values, "documentKey") ? { documentKey: values.documentKey.trim() } : {}),
      };
    },
  },
  "renewal-create": {
    title: "New renewal",
    endpoint: { module: "contracts-transfers-registration", resource: "renewals" },
    fields: [
      text("title", "Renewal title", { required: true }),
      entityField("contractId", "Contract", CONTRACT),
      day("dueOn", "Due on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.contractId ? { contractId: values.contractId } : {}),
        ...(opt(values, "dueOn") ? { dueOn: values.dueOn } : {}),
      };
    },
  },
  "loan-create": {
    title: "New loan",
    endpoint: { module: "contracts-transfers-registration", resource: "loans" },
    fields: [
      text("title", "Loan title", { required: true }),
      entityField("playerId", "Player", PLAYER),
      text("otherClub", "Other club"),
      day("startsOn", "Starts on"),
      day("endsOn", "Ends on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.playerId ? { playerId: values.playerId } : {}),
        ...(opt(values, "otherClub") ? { otherClub: values.otherClub.trim() } : {}),
        ...(opt(values, "startsOn") ? { startsOn: values.startsOn } : {}),
        ...(opt(values, "endsOn") ? { endsOn: values.endsOn } : {}),
      };
    },
  },
  "transfer-create": {
    title: "New transfer",
    endpoint: { module: "contracts-transfers-registration", resource: "transfers" },
    fields: [
      text("title", "Transfer title", { required: true }),
      entityField("playerId", "Player", PLAYER),
      text("otherClub", "Other club"),
      selectField("direction", "Direction", [
        { label: "Incoming", value: "in" },
        { label: "Outgoing", value: "out" },
      ]),
      entityField("windowId", "Transfer window", {
        module: "contracts-transfers-registration",
        resource: "transfer-windows",
        labelKey: "title",
        idKey: "windowId",
      }),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.playerId ? { playerId: values.playerId } : {}),
        ...(opt(values, "otherClub") ? { otherClub: values.otherClub.trim() } : {}),
        ...(opt(values, "direction") ? { direction: values.direction } : {}),
        ...(values.windowId ? { windowId: values.windowId } : {}),
      };
    },
  },
  "registration-create": {
    title: "New registration",
    endpoint: { module: "contracts-transfers-registration", resource: "registrations" },
    fields: [
      text("title", "Registration title", { required: true }),
      entityField("playerId", "Player", PLAYER),
      text("competition", "Competition"),
      day("dueOn", "Due on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.playerId ? { playerId: values.playerId } : {}),
        ...(opt(values, "competition") ? { competition: values.competition.trim() } : {}),
        ...(opt(values, "dueOn") ? { dueOn: values.dueOn } : {}),
      };
    },
  },
  "transfer-window-create": {
    title: "New transfer window",
    endpoint: { module: "contracts-transfers-registration", resource: "transfer-windows" },
    fields: [
      text("title", "Window title", { required: true }),
      day("opensOn", "Opens on"),
      day("closesOn", "Closes on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "opensOn") ? { opensOn: values.opensOn } : {}),
        ...(opt(values, "closesOn") ? { closesOn: values.closesOn } : {}),
      };
    },
  },
  "agent-create": {
    title: "New agent",
    endpoint: { module: "contracts-transfers-registration", resource: "agents" },
    fields: [
      text("title", "Agent name", { required: true }),
      text("agency", "Agency"),
      text("contact", "Contact details"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "agency") ? { agency: values.agency.trim() } : {}),
        ...(opt(values, "contact") ? { contact: values.contact.trim() } : {}),
      };
    },
  },
  "obligation-create": {
    title: "New obligation",
    endpoint: { module: "contracts-transfers-registration", resource: "obligations" },
    fields: [
      text("title", "Obligation title", { required: true }),
      entityField("contractId", "Contract", CONTRACT),
      text("obligationType", "Obligation type"),
      day("dueOn", "Due on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.contractId ? { contractId: values.contractId } : {}),
        ...(opt(values, "obligationType") ? { obligationType: values.obligationType.trim() } : {}),
        ...(opt(values, "dueOn") ? { dueOn: values.dueOn } : {}),
      };
    },
  },
  "work-permit-create": {
    title: "New work permit",
    endpoint: { module: "contracts-transfers-registration", resource: "work-permits" },
    fields: [
      text("title", "Permit title", { required: true }),
      entityField("playerId", "Player", PLAYER),
      text("permitType", "Permit type"),
      day("expiresOn", "Expires on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.playerId ? { playerId: values.playerId } : {}),
        ...(opt(values, "permitType") ? { permitType: values.permitType.trim() } : {}),
        ...(opt(values, "expiresOn") ? { expiresOn: values.expiresOn } : {}),
      };
    },
  },
  "scouting-target-create": {
    title: "Add player",
    endpoint: { module: "recruitment-scouting-talent-identification", resource: "targets" },
    fields: TARGET_PROFILE_FIELDS,
    build: buildTargetProfile,
  },
  // Edit mode (FormRenderer `record`): same fields, PATCH to the
  // existing targets resource. Blank fields are left unchanged.
  "scouting-target-edit": {
    title: "Edit player",
    endpoint: { module: "recruitment-scouting-talent-identification", resource: "targets" },
    fields: TARGET_PROFILE_FIELDS,
    build: buildTargetProfile,
  },
  "scouting-assignment-create": {
    title: "New scouting assignment",
    endpoint: { module: "recruitment-scouting-talent-identification", resource: "scouting-assignments" },
    fields: [
      text("title", "Assignment title", { required: true }),
      entityField("scoutId", "Scout (staff)", STAFF),
      entityField("targetId", "Target", RECRUITMENT_TARGET),
      entityField("fixtureId", "Fixture", FIXTURE),
      day("dueOn", "Due on"),
      area("observationNote", "Observation notes"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.scoutId ? { scoutId: values.scoutId } : {}),
        ...(values.targetId ? { targetId: values.targetId } : {}),
        ...(values.fixtureId ? { fixtureId: values.fixtureId } : {}),
        ...(opt(values, "dueOn") ? { dueOn: values.dueOn } : {}),
        ...(opt(values, "observationNote") ? { observationNote: values.observationNote.trim() } : {}),
      };
    },
  },
  // Structured scouting evaluation (recruit_scouting_reports). The
  // nine 1-10 ratings mirror the backend rating columns; submission
  // is a separate POST /:id/submit so drafts can stay incomplete.
  "scouting-report-evaluation": {
    title: "Scouting report",
    endpoint: { module: "recruitment-scouting-talent-identification", resource: "scouting-reports" },
    fields: [
      section("sectionPlayer", "Player and assignment"),
      text("title", "Report title", { required: true }),
      entityField("targetId", "Player", RECRUITMENT_TARGET),
      entityField("assignmentId", "Assignment", RECRUITMENT_ASSIGNMENT),
      section("sectionTechnical", "Technical assessment"),
      ratingField("firstTouch", "First touch"),
      ratingField("passing", "Passing"),
      ratingField("dribbling", "Dribbling"),
      ratingField("finishing", "Finishing"),
      section("sectionOther", "Other assessment categories"),
      ratingField("tacticalUnderstanding", "Tactical understanding"),
      ratingField("physical", "Physical attributes"),
      ratingField("mental", "Mental attributes"),
      ratingField("positionalSuitability", "Positional suitability"),
      ratingField("potential", "Potential"),
      section("sectionObservations", "Scout observations"),
      area("strengths", "Strengths"),
      area("weaknesses", "Weaknesses"),
      area("matchEvidence", "Evidence from the match"),
      area("summary", "Overall summary"),
      section("sectionRecommendation", "Recommendation"),
      selectField("recommendation", "Recommendation", [
        { label: "Recommend", value: "recommend" },
        { label: "Monitor further", value: "monitor" },
        { label: "Do not recommend", value: "do_not_recommend" },
      ]),
      selectField("confidence", "Scout confidence", [
        { label: "Low", value: "low" },
        { label: "Medium", value: "medium" },
        { label: "High", value: "high" },
      ]),
    ],
    build(values) {
      const rating = (key) => {
        const raw = values[key];
        if (raw === "" || raw === undefined || raw === null) return undefined;
        const n = Number(raw);
        return Number.isFinite(n) ? n : undefined;
      };
      const text = (key) => {
        const raw = values[key];
        return raw && String(raw).trim() ? String(raw).trim() : undefined;
      };
      return {
        title: values.title.trim(),
        ...(values.targetId ? { targetId: values.targetId } : {}),
        ...(values.assignmentId ? { assignmentId: values.assignmentId } : {}),
        firstTouch: rating("firstTouch"),
        passing: rating("passing"),
        dribbling: rating("dribbling"),
        finishing: rating("finishing"),
        tacticalUnderstanding: rating("tacticalUnderstanding"),
        physical: rating("physical"),
        mental: rating("mental"),
        positionalSuitability: rating("positionalSuitability"),
        potential: rating("potential"),
        strengths: text("strengths"),
        weaknesses: text("weaknesses"),
        matchEvidence: text("matchEvidence"),
        recommendation: opt(values, "recommendation"),
        confidence: opt(values, "confidence"),
        summary: text("summary"),
      };
    },
  },
  "trial-create": {
    title: "New trial",
    endpoint: { module: "recruitment-scouting-talent-identification", resource: "trials" },
    fields: [
      text("title", "Trial title", { required: true }),
      entityField("targetId", "Target", RECRUITMENT_TARGET),
      day("startsOn", "Starts on"),
      day("endsOn", "Ends on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.targetId ? { targetId: values.targetId } : {}),
        ...(opt(values, "startsOn") ? { startsOn: values.startsOn } : {}),
        ...(opt(values, "endsOn") ? { endsOn: values.endsOn } : {}),
      };
    },
  },
  "medical-request-create": {
    title: "New medical request",
    endpoint: { module: "recruitment-scouting-talent-identification", resource: "medical-requests" },
    fields: [
      text("title", "Request title", { required: true }),
      entityField("targetId", "Target", RECRUITMENT_TARGET),
      moment("scheduledAt", "Scheduled at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.targetId ? { targetId: values.targetId } : {}),
        ...(opt(values, "scheduledAt") ? { scheduledAt: new Date(values.scheduledAt).toISOString() } : {}),
      };
    },
  },
  "due-diligence-create": {
    title: "New due diligence check",
    endpoint: { module: "recruitment-scouting-talent-identification", resource: "due-diligence" },
    fields: [
      text("title", "Check title", { required: true }),
      entityField("targetId", "Target", RECRUITMENT_TARGET),
      area("findings", "Findings"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.targetId ? { targetId: values.targetId } : {}),
        ...(opt(values, "findings") ? { findings: values.findings.trim() } : {}),
      };
    },
  },
  "shortlist-create": {
    title: "New shortlist",
    endpoint: { module: "recruitment-scouting-talent-identification", resource: "shortlists" },
    fields: [
      text("title", "Shortlist title", { required: true }),
      text("position", "Position"),
      area("requirements", "Requirements"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "position") ? { position: values.position.trim() } : {}),
        ...(opt(values, "requirements") ? { requirements: values.requirements.trim() } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // Finance
  // ------------------------------------------------------------------
  "budget-create": {
    title: "New budget",
    endpoint: { module: "finance-budgets-club-expenditure", resource: "budgets" },
    fields: [
      text("name", "Budget name", { required: true }),
      text("fiscalYear", "Fiscal year", { required: true, placeholder: "e.g. 2026/27" }),
      num("amount", "Amount", { required: true }),
      entityField("departmentId", "Department", DEPARTMENT),
      text("currency", "Currency", { required: true, placeholder: "e.g. GBP" }),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        fiscalYear: values.fiscalYear.trim(),
        amount: Number(values.amount || 0),
        ...(values.departmentId ? { departmentId: values.departmentId } : {}),
        currency: values.currency.trim().toUpperCase(),
      };
    },
  },
  "budget-line-create": {
    title: "New budget line",
    endpoint: { module: "finance-budgets-club-expenditure", resource: "budget-lines" },
    fields: [
      entityField("budgetId", "Budget", BUDGET, { required: true }),
      text("category", "Category", { required: true }),
      num("plannedAmount", "Planned amount", { required: true }),
    ],
    build(values) {
      return {
        budgetId: values.budgetId,
        category: values.category.trim(),
        plannedAmount: Number(values.plannedAmount || 0),
      };
    },
  },
  "expenditure-create": {
    title: "New expenditure",
    endpoint: { module: "finance-budgets-club-expenditure", resource: "expenditures" },
    fields: [
      text("category", "Category", { required: true }),
      num("amount", "Amount", { required: true }),
      day("incurredOn", "Incurred on"),
      entityField("budgetId", "Budget", BUDGET),
      text("matchweekRef", "Matchweek reference"),
    ],
    build(values) {
      return {
        category: values.category.trim(),
        amount: Number(values.amount || 0),
        ...(opt(values, "incurredOn") ? { incurredOn: values.incurredOn } : {}),
        ...(values.budgetId ? { budgetId: values.budgetId } : {}),
        ...(opt(values, "matchweekRef") ? { matchweekRef: values.matchweekRef.trim() } : {}),
      };
    },
  },
  "purchase-request-create": {
    title: "New purchase request",
    endpoint: { module: "finance-budgets-club-expenditure", resource: "purchase-requests" },
    fields: [
      text("title", "Request title", { required: true }),
      num("amount", "Amount", { required: true }),
      entityField("requesterId", "Requester (staff)", STAFF),
      entityField("budgetId", "Budget", BUDGET),
      text("currency", "Currency", { placeholder: "e.g. GBP - required when no budget is linked" }),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        amount: Number(values.amount || 0),
        ...(values.requesterId ? { requesterId: values.requesterId } : {}),
        ...(values.budgetId ? { budgetId: values.budgetId } : {}),
        ...(opt(values, "currency") ? { currency: values.currency.trim().toUpperCase() } : {}),
      };
    },
  },
  "supplier-create": {
    title: "New supplier",
    endpoint: { module: "finance-budgets-club-expenditure", resource: "suppliers" },
    fields: [
      text("name", "Supplier name", { required: true }),
      text("category", "Category"),
      text("contactName", "Contact name"),
      text("contactEmail", "Contact email"),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        ...(opt(values, "category") ? { category: values.category.trim() } : {}),
        ...(opt(values, "contactName") ? { contactName: values.contactName.trim() } : {}),
        ...(opt(values, "contactEmail") ? { contactEmail: values.contactEmail.trim() } : {}),
      };
    },
  },
  "invoice-create": {
    title: "New invoice",
    endpoint: { module: "finance-budgets-club-expenditure", resource: "invoices" },
    fields: [
      entityField("supplierId", "Supplier", SUPPLIER),
      text("invoiceRef", "Invoice reference", { required: true }),
      num("amount", "Amount", { required: true }),
      text("currency", "Currency", { required: true, placeholder: "e.g. GBP" }),
      day("dueOn", "Due on"),
    ],
    build(values) {
      return {
        ...(values.supplierId ? { supplierId: values.supplierId } : {}),
        invoiceRef: values.invoiceRef.trim(),
        amount: Number(values.amount || 0),
        currency: values.currency.trim().toUpperCase(),
        ...(opt(values, "dueOn") ? { dueOn: values.dueOn } : {}),
      };
    },
  },
  "expense-report-create": {
    title: "New expense report",
    endpoint: { module: "finance-budgets-club-expenditure", resource: "expense-reports" },
    fields: [
      entityField("submitterId", "Submitter (staff)", STAFF, { required: true }),
      text("title", "Report title", { required: true }),
      num("total", "Total amount"),
    ],
    build(values) {
      return {
        submitterId: values.submitterId,
        title: values.title.trim(),
        ...(opt(values, "total") !== undefined && values.total !== "" ? { total: Number(values.total) } : {}),
      };
    },
  },
  "fine-fund-entry-create": {
    title: "New fine fund entry",
    endpoint: { module: "finance-budgets-club-expenditure", resource: "fine-fund-ledger" },
    fields: [
      text("entryType", "Entry type", { required: true, placeholder: "e.g. fine, donation" }),
      num("amount", "Amount", { required: true }),
      area("description", "Description"),
      text("fineRef", "Fine reference"),
    ],
    build(values) {
      return {
        entryType: values.entryType.trim(),
        amount: Number(values.amount || 0),
        ...(opt(values, "description") ? { description: values.description.trim() } : {}),
        ...(opt(values, "fineRef") ? { fineRef: values.fineRef.trim() } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // Club operations
  // ------------------------------------------------------------------
  "trip-create": {
    title: "New trip",
    endpoint: { module: "travel-logistics-management", resource: "trips" },
    fields: [
      text("title", "Trip title", { required: true }),
      text("tripType", "Trip type", { required: true, placeholder: "e.g. away fixture, tour" }),
      moment("departsAt", "Departs at", { required: true }),
      moment("returnsAt", "Returns at"),
      text("destination", "Destination"),
      entityField("fixtureId", "Linked fixture", FIXTURE),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        tripType: values.tripType.trim(),
        departsAt: new Date(values.departsAt).toISOString(),
        ...(opt(values, "returnsAt") ? { returnsAt: new Date(values.returnsAt).toISOString() } : {}),
        ...(opt(values, "destination") ? { destination: values.destination.trim() } : {}),
        ...(opt(values, "fixtureId") ? { fixtureId: values.fixtureId } : {}),
      };
    },
  },
  "travel-booking-create": {
    title: "New travel booking",
    endpoint: { module: "travel-logistics-management", resource: "bookings" },
    fields: [
      entityField("tripId", "Trip", TRIP, { required: true }),
      text("bookingType", "Booking type", { required: true, placeholder: "e.g. flight, hotel, train" }),
      text("provider", "Provider"),
      text("reference", "Booking reference"),
      moment("startsAt", "Starts at"),
    ],
    build(values) {
      return {
        tripId: values.tripId,
        bookingType: values.bookingType.trim(),
        ...(opt(values, "provider") ? { provider: values.provider.trim() } : {}),
        ...(opt(values, "reference") ? { reference: values.reference.trim() } : {}),
        ...(opt(values, "startsAt") ? { startsAt: new Date(values.startsAt).toISOString() } : {}),
      };
    },
  },
  "traveller-create": {
    title: "New traveller",
    endpoint: { module: "travel-logistics-management", resource: "traveller-manifest" },
    fields: [
      entityField("tripId", "Trip", TRIP, { required: true }),
      entityField("personId", "Person (player)", PLAYER, { required: true }),
      text("personType", "Person type", { placeholder: "e.g. player, staff" }),
    ],
    build(values) {
      return {
        tripId: values.tripId,
        personId: values.personId,
        ...(opt(values, "personType") ? { personType: values.personType.trim() } : {}),
      };
    },
  },
  "disruption-create": {
    title: "New travel disruption",
    endpoint: { module: "travel-logistics-management", resource: "disruptions" },
    fields: [
      entityField("tripId", "Trip", TRIP, { required: true }),
      area("description", "Description", { required: true }),
      moment("reportedAt", "Reported at"),
    ],
    build(values) {
      return {
        tripId: values.tripId,
        description: values.description.trim(),
        ...(opt(values, "reportedAt") ? { reportedAt: new Date(values.reportedAt).toISOString() } : {}),
      };
    },
  },
  "accommodation-create": {
    title: "New accommodation",
    endpoint: { module: "travel-accommodation-relocation", resource: "accommodations" },
    fields: [
      text("name", "Accommodation name", { required: true }),
      text("accommodationType", "Type", { required: true, placeholder: "e.g. hotel" }),
      text("address", "Address"),
      text("city", "City"),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        accommodationType: values.accommodationType.trim(),
        ...(opt(values, "address") ? { address: values.address.trim() } : {}),
        ...(opt(values, "city") ? { city: values.city.trim() } : {}),
      };
    },
  },
  "reservation-create": {
    title: "New reservation",
    endpoint: { module: "travel-accommodation-relocation", resource: "reservations" },
    fields: [
      entityField("accommodationId", "Accommodation", ACCOMMODATION, { required: true }),
      entityField("tripId", "Trip", TRIP),
      day("checkIn", "Check-in", { required: true }),
      day("checkOut", "Check-out", { required: true }),
    ],
    build(values) {
      return {
        accommodationId: values.accommodationId,
        ...(values.tripId ? { tripId: values.tripId } : {}),
        checkIn: values.checkIn,
        checkOut: values.checkOut,
      };
    },
  },
  "kit-item-create": {
    title: "New kit item",
    endpoint: { module: "kit-equipment-management", resource: "items" },
    fields: [
      text("name", "Item name", { required: true }),
      text("category", "Category", { required: true }),
      text("sku", "SKU"),
      text("size", "Size"),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        category: values.category.trim(),
        ...(opt(values, "sku") ? { sku: values.sku.trim() } : {}),
        ...(opt(values, "size") ? { size: values.size.trim() } : {}),
      };
    },
  },
  "stock-level-create": {
    title: "New stock level",
    endpoint: { module: "kit-equipment-management", resource: "stock-levels" },
    fields: [
      entityField("itemId", "Item", KIT_ITEM, { required: true }),
      text("location", "Location"),
      num("quantity", "Quantity", { required: true }),
    ],
    build(values) {
      return {
        itemId: values.itemId,
        ...(opt(values, "location") ? { location: values.location.trim() } : {}),
        quantity: Number(values.quantity || 0),
      };
    },
  },
  "kit-order-create": {
    title: "New kit order",
    endpoint: { module: "kit-equipment-management", resource: "orders" },
    fields: [
      text("supplier", "Supplier", { required: true }),
      area("description", "Description", { required: true }),
      day("orderedOn", "Ordered on"),
    ],
    build(values) {
      return {
        supplier: values.supplier.trim(),
        description: values.description.trim(),
        ...(opt(values, "orderedOn") ? { orderedOn: values.orderedOn } : {}),
      };
    },
  },
  "kit-plan-create": {
    title: "New matchday kit plan",
    endpoint: { module: "kit-equipment-management", resource: "matchday-kit-plans" },
    fields: [
      entityField("fixtureId", "Fixture", FIXTURE, { required: true }),
      text("kitType", "Kit type", { required: true, placeholder: "e.g. home, away" }),
      area("notes", "Notes"),
    ],
    build(values) {
      return {
        fixtureId: values.fixtureId,
        kitType: values.kitType.trim(),
        ...(opt(values, "notes") ? { notes: values.notes.trim() } : {}),
      };
    },
  },
  "facility-create": {
    title: "New facility",
    endpoint: { module: "facilities-infrastructure-maintenance", resource: "facilities" },
    fields: [
      text("name", "Facility name", { required: true }),
      text("facilityType", "Facility type", { required: true }),
      text("location", "Location"),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        facilityType: values.facilityType.trim(),
        ...(opt(values, "location") ? { location: values.location.trim() } : {}),
      };
    },
  },
  "facility-booking-create": {
    title: "New facility booking",
    endpoint: { module: "facilities-infrastructure-maintenance", resource: "bookings" },
    fields: [
      entityField("facilityId", "Facility", FACILITY, { required: true }),
      text("title", "Booking title", { required: true }),
      moment("startsAt", "Starts at", { required: true }),
      moment("endsAt", "Ends at", { required: true }),
    ],
    build(values) {
      return {
        facilityId: values.facilityId,
        title: values.title.trim(),
        startsAt: new Date(values.startsAt).toISOString(),
        endsAt: new Date(values.endsAt).toISOString(),
      };
    },
  },
  "repair-request-create": {
    title: "New repair request",
    endpoint: { module: "facilities-infrastructure-maintenance", resource: "repair-requests" },
    fields: [
      entityField("facilityId", "Facility", FACILITY),
      text("title", "Request title", { required: true }),
      area("description", "Description"),
      text("priority", "Priority", { placeholder: "e.g. low, medium, high" }),
    ],
    build(values) {
      return {
        ...(values.facilityId ? { facilityId: values.facilityId } : {}),
        title: values.title.trim(),
        ...(opt(values, "description") ? { description: values.description.trim() } : {}),
        ...(opt(values, "priority") ? { priority: values.priority.trim() } : {}),
      };
    },
  },
  "matchday-plan-create": {
    title: "New matchday plan",
    endpoint: { module: "matchday-operations-incident-centre", resource: "matchday-plans" },
    fields: [
      text("title", "Plan title", { required: true }),
      entityField("fixtureId", "Fixture", FIXTURE),
      moment("startsAt", "Starts at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.fixtureId ? { fixtureId: values.fixtureId } : {}),
        ...(opt(values, "startsAt") ? { startsAt: new Date(values.startsAt).toISOString() } : {}),
      };
    },
  },
  "checklist-item-create": {
    title: "New checklist item",
    endpoint: { module: "matchday-operations-incident-centre", resource: "checklist-items" },
    fields: [
      text("title", "Item title", { required: true }),
      entityField("planId", "Matchday plan", MATCHDAY_PLAN),
      entityField("departmentId", "Department", DEPARTMENT),
      entityField("ownerId", "Owner (staff)", STAFF),
      moment("dueAt", "Due at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.planId ? { planId: values.planId } : {}),
        ...(values.departmentId ? { departmentId: values.departmentId } : {}),
        ...(values.ownerId ? { ownerId: values.ownerId } : {}),
        ...(opt(values, "dueAt") ? { dueAt: new Date(values.dueAt).toISOString() } : {}),
      };
    },
  },
  "matchday-incident-create": {
    title: "New matchday incident",
    endpoint: { module: "matchday-operations-incident-centre", resource: "incidents" },
    fields: [
      text("title", "Incident title", { required: true }),
      entityField("fixtureId", "Fixture", FIXTURE),
      text("severity", "Severity"),
      text("location", "Location"),
      moment("occurredAt", "Occurred at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.fixtureId ? { fixtureId: values.fixtureId } : {}),
        ...(opt(values, "severity") ? { severity: values.severity.trim() } : {}),
        ...(opt(values, "location") ? { location: values.location.trim() } : {}),
        ...(opt(values, "occurredAt") ? { occurredAt: new Date(values.occurredAt).toISOString() } : {}),
      };
    },
  },
  "emergency-procedure-create": {
    title: "New emergency procedure",
    endpoint: { module: "matchday-operations-incident-centre", resource: "emergency-procedures" },
    fields: [
      text("title", "Procedure title", { required: true }),
      text("procedureType", "Procedure type"),
      text("documentKey", "Document reference"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "procedureType") ? { procedureType: values.procedureType.trim() } : {}),
        ...(opt(values, "documentKey") ? { documentKey: values.documentKey.trim() } : {}),
      };
    },
  },
  "menu-create": {
    title: "New menu",
    endpoint: { module: "nutrition-catering-management", resource: "menus" },
    fields: [
      text("name", "Menu name", { required: true }),
      text("mealType", "Meal type"),
      jsonField("items", "Items (JSON object)", { placeholder: '{"starter": "…", "main": "…"}' }),
    ],
    build(values) {
      const items = parseJson(values.items, "Items");
      return {
        name: values.name.trim(),
        ...(opt(values, "mealType") ? { mealType: values.mealType.trim() } : {}),
        ...(items !== undefined ? { items } : {}),
      };
    },
  },
  "meal-plan-create": {
    title: "New meal plan",
    endpoint: { module: "nutrition-catering-management", resource: "meal-plans" },
    fields: [
      text("title", "Plan title", { required: true }),
      day("planDate", "Plan date", { required: true }),
      text("mealType", "Meal type", { required: true }),
      text("audience", "Audience"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        planDate: values.planDate,
        mealType: values.mealType.trim(),
        ...(opt(values, "audience") ? { audience: values.audience.trim() } : {}),
      };
    },
  },
  "catering-order-create": {
    title: "New catering order",
    endpoint: { module: "nutrition-catering-management", resource: "catering-orders" },
    fields: [
      entityField("supplierId", "Supplier", SUPPLIER),
      text("eventRef", "Event reference"),
      day("orderDate", "Order date"),
    ],
    build(values) {
      return {
        ...(values.supplierId ? { supplierId: values.supplierId } : {}),
        ...(opt(values, "eventRef") ? { eventRef: values.eventRef.trim() } : {}),
        ...(opt(values, "orderDate") ? { orderDate: values.orderDate } : {}),
      };
    },
  },
  "supplement-approval-create": {
    title: "New supplement approval",
    endpoint: { module: "nutrition-catering-management", resource: "supplement-approvals" },
    fields: [
      entityField("playerId", "Player", PLAYER, { required: true }),
      text("product", "Product", { required: true }),
      area("reason", "Reason"),
    ],
    build(values) {
      return {
        playerId: values.playerId,
        product: values.product.trim(),
        ...(opt(values, "reason") ? { reason: values.reason.trim() } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // People & academy / staff HR
  // ------------------------------------------------------------------
  "staff-create": {
    title: "New staff member",
    endpoint: { module: "staff-management-human-resources", resource: "staff" },
    fields: [
      text("fullName", "Full name", { required: true }),
      text("jobTitle", "Job title", { required: true }),
      entityField("departmentId", "Department", DEPARTMENT),
      day("startOn", "Start date"),
    ],
    build(values) {
      return {
        fullName: values.fullName.trim(),
        jobTitle: values.jobTitle.trim(),
        ...(values.departmentId ? { departmentId: values.departmentId } : {}),
        ...(opt(values, "startOn") ? { startOn: values.startOn } : {}),
      };
    },
  },
  "staff-contract-create": {
    title: "New staff contract",
    endpoint: { module: "staff-management-human-resources", resource: "contracts" },
    fields: [
      entityField("staffId", "Staff member", STAFF, { required: true }),
      text("contractType", "Contract type"),
      day("startsOn", "Starts on"),
      day("endsOn", "Ends on"),
    ],
    build(values) {
      return {
        staffId: values.staffId,
        ...(opt(values, "contractType") ? { contractType: values.contractType.trim() } : {}),
        ...(opt(values, "startsOn") ? { startsOn: values.startsOn } : {}),
        ...(opt(values, "endsOn") ? { endsOn: values.endsOn } : {}),
      };
    },
  },
  "leave-request-create": {
    title: "New leave request",
    endpoint: { module: "staff-management-human-resources", resource: "leave-requests" },
    fields: [
      entityField("staffId", "Staff member", STAFF, { required: true }),
      day("startsOn", "Starts on", { required: true }),
      day("endsOn", "Ends on", { required: true }),
    ],
    build(values) {
      return { staffId: values.staffId, startsOn: values.startsOn, endsOn: values.endsOn };
    },
  },
  "shift-create": {
    title: "New shift",
    endpoint: { module: "staff-management-human-resources", resource: "shifts" },
    fields: [
      entityField("staffId", "Staff member", STAFF, { required: true }),
      day("shiftDate", "Shift date", { required: true }),
      text("startTime", "Start time", { placeholder: "HH:MM" }),
      text("endTime", "End time", { placeholder: "HH:MM" }),
    ],
    build(values) {
      return {
        staffId: values.staffId,
        shiftDate: values.shiftDate,
        ...(opt(values, "startTime") ? { startTime: values.startTime.trim() } : {}),
        ...(opt(values, "endTime") ? { endTime: values.endTime.trim() } : {}),
      };
    },
  },
  "staff-training-create": {
    title: "New staff training record",
    endpoint: { module: "staff-management-human-resources", resource: "training-records" },
    fields: [
      entityField("staffId", "Staff member", STAFF, { required: true }),
      text("course", "Course", { required: true }),
      day("completedOn", "Completed on"),
    ],
    build(values) {
      return {
        staffId: values.staffId,
        course: values.course.trim(),
        ...(opt(values, "completedOn") ? { completedOn: values.completedOn } : {}),
      };
    },
  },
  "performance-review-create": {
    title: "New performance review",
    endpoint: { module: "staff-management-human-resources", resource: "performance-reviews" },
    fields: [
      entityField("staffId", "Staff member", STAFF, { required: true }),
      day("reviewOn", "Review date"),
      text("summaryRef", "Summary reference"),
    ],
    build(values) {
      return {
        staffId: values.staffId,
        ...(opt(values, "reviewOn") ? { reviewOn: values.reviewOn } : {}),
        ...(opt(values, "summaryRef") ? { summaryRef: values.summaryRef.trim() } : {}),
      };
    },
  },
  "staff-onboarding-create": {
    title: "New staff onboarding task",
    endpoint: { module: "staff-management-human-resources", resource: "onboarding-tasks" },
    fields: [
      entityField("staffId", "Staff member", STAFF, { required: true }),
      text("title", "Task title", { required: true }),
      day("dueOn", "Due on"),
    ],
    build(values) {
      return {
        staffId: values.staffId,
        title: values.title.trim(),
        ...(opt(values, "dueOn") ? { dueOn: values.dueOn } : {}),
      };
    },
  },
  "department-create": {
    title: "New department",
    endpoint: { module: "department-management", resource: "departments" },
    fields: [
      text("name", "Department name", { required: true }),
      text("code", "Department code", { required: true, placeholder: "e.g. MED" }),
      entityField("headId", "Head (staff)", STAFF),
      entityField("parentId", "Parent department", DEPARTMENT),
    ],
    build(values) {
      return {
        name: values.name.trim(),
        code: values.code.trim(),
        ...(values.headId ? { headId: values.headId } : {}),
        ...(values.parentId ? { parentId: values.parentId } : {}),
      };
    },
  },
  "department-member-create": {
    title: "New department member",
    endpoint: { module: "department-management", resource: "members" },
    fields: [
      entityField("departmentId", "Department", DEPARTMENT, { required: true }),
      entityField("personId", "Person (staff)", STAFF, { required: true }),
      text("roleTitle", "Role title"),
    ],
    build(values) {
      return {
        departmentId: values.departmentId,
        personId: values.personId,
        ...(opt(values, "roleTitle") ? { roleTitle: values.roleTitle.trim() } : {}),
      };
    },
  },
  "department-objective-create": {
    title: "New department objective",
    endpoint: { module: "department-management", resource: "objectives" },
    fields: [
      entityField("departmentId", "Department", DEPARTMENT, { required: true }),
      text("title", "Objective", { required: true }),
      day("dueOn", "Due on"),
    ],
    build(values) {
      return {
        departmentId: values.departmentId,
        title: values.title.trim(),
        ...(opt(values, "dueOn") ? { dueOn: values.dueOn } : {}),
      };
    },
  },

  // ------------------------------------------------------------------
  // Governance / media / intelligence / administration
  // ------------------------------------------------------------------
  "policy-create": {
    title: "New policy",
    endpoint: { module: "club-ethics-conduct-compliance", resource: "policies" },
    fields: [
      text("title", "Policy title", { required: true }),
      text("policyType", "Policy type", { required: true }),
      text("version", "Version", { required: true, placeholder: "e.g. 1.0" }),
      day("effectiveFrom", "Effective from"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        policyType: values.policyType.trim(),
        version: values.version.trim(),
        ...(opt(values, "effectiveFrom") ? { effectiveFrom: values.effectiveFrom } : {}),
      };
    },
  },
  "investigation-create": {
    title: "New investigation",
    endpoint: { module: "club-ethics-conduct-compliance", resource: "investigations" },
    fields: [
      text("title", "Investigation title", { required: true }),
      text("caseRef", "Case reference", { required: true }),
      entityField("leadId", "Lead investigator (staff)", STAFF),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        caseRef: values.caseRef.trim(),
        ...(values.leadId ? { leadId: values.leadId } : {}),
      };
    },
  },
  "audit-create": {
    title: "New audit",
    endpoint: { module: "club-ethics-conduct-compliance", resource: "audits" },
    fields: [
      text("title", "Audit title", { required: true }),
      area("scope", "Scope"),
      day("dueOn", "Due on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "scope") ? { scope: values.scope.trim() } : {}),
        ...(opt(values, "dueOn") ? { dueOn: values.dueOn } : {}),
      };
    },
  },
  "declaration-create": {
    title: "New declaration",
    endpoint: { module: "club-ethics-conduct-compliance", resource: "declarations" },
    fields: [
      entityField("declarantId", "Declarant (staff)", STAFF, { required: true }),
      text("declarationType", "Declaration type", { required: true }),
      area("description", "Description"),
    ],
    build(values) {
      return {
        declarantId: values.declarantId,
        declarationType: values.declarationType.trim(),
        ...(opt(values, "description") ? { description: values.description.trim() } : {}),
      };
    },
  },
  "risk-create": {
    title: "New risk",
    endpoint: { module: "security-safety-risk-management", resource: "risks" },
    fields: [
      text("title", "Risk title", { required: true }),
      entityField("ownerId", "Owner (staff)", STAFF),
      text("likelihood", "Likelihood"),
      text("impact", "Impact"),
      area("mitigation", "Mitigation"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.ownerId ? { ownerId: values.ownerId } : {}),
        ...(opt(values, "likelihood") ? { likelihood: values.likelihood.trim() } : {}),
        ...(opt(values, "impact") ? { impact: values.impact.trim() } : {}),
        ...(opt(values, "mitigation") ? { mitigation: values.mitigation.trim() } : {}),
      };
    },
  },
  "security-incident-create": {
    title: "New security incident",
    endpoint: { module: "security-safety-risk-management", resource: "incidents" },
    fields: [
      text("title", "Incident title", { required: true }),
      text("severity", "Severity"),
      text("location", "Location"),
      moment("occurredAt", "Occurred at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "severity") ? { severity: values.severity.trim() } : {}),
        ...(opt(values, "location") ? { location: values.location.trim() } : {}),
        ...(opt(values, "occurredAt") ? { occurredAt: new Date(values.occurredAt).toISOString() } : {}),
      };
    },
  },
  "security-procedure-create": {
    title: "New security procedure",
    endpoint: { module: "security-safety-risk-management", resource: "procedures" },
    fields: [
      text("title", "Procedure title", { required: true }),
      text("procedureType", "Procedure type"),
      text("documentKey", "Document reference"),
      day("reviewOn", "Review on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "procedureType") ? { procedureType: values.procedureType.trim() } : {}),
        ...(opt(values, "documentKey") ? { documentKey: values.documentKey.trim() } : {}),
        ...(opt(values, "reviewOn") ? { reviewOn: values.reviewOn } : {}),
      };
    },
  },
  "security-plan-create": {
    title: "New security plan",
    endpoint: { module: "security-safety-risk-management", resource: "security-plans" },
    fields: [
      text("title", "Plan title", { required: true }),
      entityField("fixtureId", "Fixture", FIXTURE),
      text("planType", "Plan type"),
      text("documentKey", "Document reference"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.fixtureId ? { fixtureId: values.fixtureId } : {}),
        ...(opt(values, "planType") ? { planType: values.planType.trim() } : {}),
        ...(opt(values, "documentKey") ? { documentKey: values.documentKey.trim() } : {}),
      };
    },
  },
  "access-pass-create": {
    title: "New access pass",
    endpoint: { module: "security-safety-risk-management", resource: "access-passes" },
    fields: [
      text("title", "Pass title", { required: true }),
      entityField("holderId", "Holder (staff)", STAFF),
      text("area", "Area"),
      moment("validFromAt", "Valid from"),
      moment("validToAt", "Valid to"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.holderId ? { holderId: values.holderId } : {}),
        ...(opt(values, "area") ? { area: values.area.trim() } : {}),
        ...(opt(values, "validFromAt") ? { validFromAt: new Date(values.validFromAt).toISOString() } : {}),
        ...(opt(values, "validToAt") ? { validToAt: new Date(values.validToAt).toISOString() } : {}),
      };
    },
  },
  "visitor-create": {
    title: "New visitor",
    endpoint: { module: "security-safety-risk-management", resource: "visitors" },
    fields: [
      text("title", "Visitor name", { required: true }),
      entityField("hostId", "Host (staff)", STAFF),
      moment("visitAt", "Visit at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.hostId ? { hostId: values.hostId } : {}),
        ...(opt(values, "visitAt") ? { visitAt: new Date(values.visitAt).toISOString() } : {}),
      };
    },
  },
  "interview-create": {
    title: "New interview",
    endpoint: { module: "media-marketing-club-communications", resource: "interviews" },
    fields: [
      text("title", "Interview title", { required: true }),
      entityField("playerId", "Player", PLAYER),
      text("outlet", "Outlet"),
      moment("startsAt", "Starts at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.playerId ? { playerId: values.playerId } : {}),
        ...(opt(values, "outlet") ? { outlet: values.outlet.trim() } : {}),
        ...(opt(values, "startsAt") ? { startsAt: new Date(values.startsAt).toISOString() } : {}),
      };
    },
  },
  "content-item-create": {
    title: "New content item",
    endpoint: { module: "media-marketing-club-communications", resource: "content-items" },
    fields: [
      text("title", "Content title", { required: true }),
      text("contentType", "Content type"),
      entityField("fixtureId", "Fixture", FIXTURE),
      area("body", "Body"),
      moment("publishAt", "Publish at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "contentType") ? { contentType: values.contentType.trim() } : {}),
        ...(values.fixtureId ? { fixtureId: values.fixtureId } : {}),
        ...(opt(values, "body") ? { body: values.body.trim() } : {}),
        ...(opt(values, "publishAt") ? { publishAt: new Date(values.publishAt).toISOString() } : {}),
      };
    },
  },
  "campaign-create": {
    title: "New campaign",
    endpoint: { module: "media-marketing-club-communications", resource: "campaigns" },
    fields: [
      text("title", "Campaign title", { required: true }),
      day("startsOn", "Starts on"),
      day("endsOn", "Ends on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "startsOn") ? { startsOn: values.startsOn } : {}),
        ...(opt(values, "endsOn") ? { endsOn: values.endsOn } : {}),
      };
    },
  },
  "media-request-create": {
    title: "New media request",
    endpoint: { module: "media-communications-management", resource: "media-requests" },
    fields: [
      text("title", "Request title", { required: true }),
      text("outlet", "Outlet"),
      text("requestedBy", "Requested by"),
      moment("dueAt", "Due at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "outlet") ? { outlet: values.outlet.trim() } : {}),
        ...(opt(values, "requestedBy") ? { requestedBy: values.requestedBy.trim() } : {}),
        ...(opt(values, "dueAt") ? { dueAt: new Date(values.dueAt).toISOString() } : {}),
      };
    },
  },
  "press-conference-create": {
    title: "New press conference",
    endpoint: { module: "media-communications-management", resource: "press-conferences" },
    fields: [
      text("title", "Conference title", { required: true }),
      entityField("fixtureId", "Fixture", FIXTURE),
      moment("startsAt", "Starts at"),
      entityField("spokespersonId", "Spokesperson (staff)", STAFF),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.fixtureId ? { fixtureId: values.fixtureId } : {}),
        ...(opt(values, "startsAt") ? { startsAt: new Date(values.startsAt).toISOString() } : {}),
        ...(values.spokespersonId ? { spokespersonId: values.spokespersonId } : {}),
      };
    },
  },
  "statement-create": {
    title: "New statement",
    endpoint: { module: "media-communications-management", resource: "statements" },
    fields: [
      text("title", "Statement title", { required: true }),
      area("body", "Body"),
      entityField("spokespersonId", "Spokesperson (staff)", STAFF),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "body") ? { body: values.body.trim() } : {}),
        ...(values.spokespersonId ? { spokespersonId: values.spokespersonId } : {}),
      };
    },
  },
  "accreditation-create": {
    title: "New accreditation",
    endpoint: { module: "media-communications-management", resource: "accreditations" },
    fields: [
      text("title", "Accreditation title", { required: true }),
      text("outlet", "Outlet"),
      entityField("fixtureId", "Fixture", FIXTURE),
      text("applicant", "Applicant"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "outlet") ? { outlet: values.outlet.trim() } : {}),
        ...(values.fixtureId ? { fixtureId: values.fixtureId } : {}),
        ...(opt(values, "applicant") ? { applicant: values.applicant.trim() } : {}),
      };
    },
  },
  "ai-agent-create": {
    title: "New AI agent",
    endpoint: { module: "ai-football-operations-intelligence", resource: "agents" },
    fields: [
      text("title", "Agent name", { required: true }),
      text("agentType", "Agent type"),
      area("purpose", "Purpose"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "agentType") ? { agentType: values.agentType.trim() } : {}),
        ...(opt(values, "purpose") ? { purpose: values.purpose.trim() } : {}),
      };
    },
  },
  "ai-suggestion-create": {
    title: "New AI suggestion",
    endpoint: { module: "ai-football-operations-intelligence", resource: "suggestions" },
    fields: [
      text("title", "Suggestion title", { required: true }),
      entityField("agentId", "Agent", {
        module: "ai-football-operations-intelligence",
        resource: "agents",
        labelKey: "title",
        idKey: "agentId",
      }),
      area("rationale", "Rationale"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.agentId ? { agentId: values.agentId } : {}),
        ...(opt(values, "rationale") ? { rationale: values.rationale.trim() } : {}),
      };
    },
  },
  "briefing-create": {
    title: "New briefing",
    endpoint: { module: "ai-football-operations-intelligence", resource: "briefings" },
    fields: [
      text("title", "Briefing title", { required: true }),
      day("periodOn", "Period date"),
      text("storageKey", "Storage reference"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "periodOn") ? { periodOn: values.periodOn } : {}),
        ...(opt(values, "storageKey") ? { storageKey: values.storageKey.trim() } : {}),
      };
    },
  },
  "automation-rule-create": {
    title: "New automation rule",
    endpoint: { module: "ai-manager-automation", resource: "automation-rules" },
    fields: [
      text("title", "Rule name", { required: true }),
      text("triggerEvent", "Trigger event"),
      area("definition", "Rule definition"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "triggerEvent") ? { triggerEvent: values.triggerEvent.trim() } : {}),
        ...(opt(values, "definition") ? { definition: values.definition.trim() } : {}),
      };
    },
  },
  "proposed-action-create": {
    title: "New proposed action",
    endpoint: { module: "ai-manager-automation", resource: "proposed-actions" },
    fields: [
      text("title", "Action title", { required: true }),
      entityField("runId", "Workflow run", {
        module: "ai-manager-automation",
        resource: "workflow-runs",
        labelKey: "title",
        idKey: "runId",
      }),
      text("actionType", "Action type"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.runId ? { runId: values.runId } : {}),
        ...(opt(values, "actionType") ? { actionType: values.actionType.trim() } : {}),
      };
    },
  },
  "season-create": {
    title: "New season",
    endpoint: { module: "season-planning-long-term-strategy", resource: "seasons" },
    fields: [
      text("title", "Season name", { required: true }),
      day("startsOn", "Starts on"),
      day("endsOn", "Ends on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "startsOn") ? { startsOn: values.startsOn } : {}),
        ...(opt(values, "endsOn") ? { endsOn: values.endsOn } : {}),
      };
    },
  },
  "season-objective-create": {
    title: "New season objective",
    endpoint: { module: "season-planning-long-term-strategy", resource: "objectives" },
    fields: [
      text("title", "Objective", { required: true }),
      entityField("seasonId", "Season", SEASON),
      entityField("departmentId", "Department", DEPARTMENT),
      entityField("ownerId", "Owner (staff)", STAFF),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.seasonId ? { seasonId: values.seasonId } : {}),
        ...(values.departmentId ? { departmentId: values.departmentId } : {}),
        ...(values.ownerId ? { ownerId: values.ownerId } : {}),
      };
    },
  },
  "squad-plan-create": {
    title: "New squad plan",
    endpoint: { module: "season-planning-long-term-strategy", resource: "squad-plans" },
    fields: [
      text("title", "Plan title", { required: true }),
      entityField("seasonId", "Season", SEASON),
      text("position", "Position focus"),
      area("notes", "Notes"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.seasonId ? { seasonId: values.seasonId } : {}),
        ...(opt(values, "position") ? { position: values.position.trim() } : {}),
        ...(opt(values, "notes") ? { notes: values.notes.trim() } : {}),
      };
    },
  },
  "season-review-create": {
    title: "New season review",
    endpoint: { module: "season-planning-long-term-strategy", resource: "reviews" },
    fields: [
      text("title", "Review title", { required: true }),
      entityField("seasonId", "Season", SEASON),
      text("reviewType", "Review type"),
      area("findings", "Findings"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.seasonId ? { seasonId: values.seasonId } : {}),
        ...(opt(values, "reviewType") ? { reviewType: values.reviewType.trim() } : {}),
        ...(opt(values, "findings") ? { findings: values.findings.trim() } : {}),
      };
    },
  },
  "initiative-create": {
    title: "New initiative",
    endpoint: { module: "season-planning-long-term-strategy", resource: "initiatives" },
    fields: [
      text("title", "Initiative title", { required: true }),
      entityField("seasonId", "Season", SEASON),
      entityField("ownerId", "Owner (staff)", STAFF),
      day("dueOn", "Due on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.seasonId ? { seasonId: values.seasonId } : {}),
        ...(values.ownerId ? { ownerId: values.ownerId } : {}),
        ...(opt(values, "dueOn") ? { dueOn: values.dueOn } : {}),
      };
    },
  },
  "announcement-create": {
    title: "New announcement",
    endpoint: { module: "communication-internal-collaboration", resource: "announcements" },
    fields: [
      text("title", "Announcement title", { required: true }),
      area("body", "Body"),
      text("audience", "Audience"),
      moment("publishedAt", "Publish at"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "body") ? { body: values.body.trim() } : {}),
        ...(opt(values, "audience") ? { audience: values.audience.trim() } : {}),
        ...(opt(values, "publishedAt") ? { publishedAt: new Date(values.publishedAt).toISOString() } : {}),
      };
    },
  },
  "meeting-create": {
    title: "New meeting",
    endpoint: { module: "communication-internal-collaboration", resource: "meetings" },
    fields: [
      text("title", "Meeting title", { required: true }),
      moment("startsAt", "Starts at"),
      moment("endsAt", "Ends at"),
      text("location", "Location"),
      area("minutes", "Agenda / minutes"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "startsAt") ? { startsAt: new Date(values.startsAt).toISOString() } : {}),
        ...(opt(values, "endsAt") ? { endsAt: new Date(values.endsAt).toISOString() } : {}),
        ...(opt(values, "location") ? { location: values.location.trim() } : {}),
        ...(opt(values, "minutes") ? { minutes: values.minutes.trim() } : {}),
      };
    },
  },
  "action-item-create": {
    title: "New action item",
    endpoint: { module: "communication-internal-collaboration", resource: "action-items" },
    fields: [
      text("title", "Action title", { required: true }),
      entityField("ownerId", "Owner (staff)", STAFF),
      entityField("meetingId", "Meeting", {
        module: "communication-internal-collaboration",
        resource: "meetings",
        labelKey: "title",
        idKey: "meetingId",
      }),
      day("dueOn", "Due on"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.ownerId ? { ownerId: values.ownerId } : {}),
        ...(values.meetingId ? { meetingId: values.meetingId } : {}),
        ...(opt(values, "dueOn") ? { dueOn: values.dueOn } : {}),
      };
    },
  },
  "escalation-create": {
    title: "New escalation",
    endpoint: { module: "communication-internal-collaboration", resource: "escalations" },
    fields: [
      text("title", "Escalation title", { required: true }),
      entityField("raisedById", "Raised by (staff)", STAFF),
      entityField("ownerId", "Owner (staff)", STAFF),
      text("severity", "Severity"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.raisedById ? { raisedById: values.raisedById } : {}),
        ...(values.ownerId ? { ownerId: values.ownerId } : {}),
        ...(opt(values, "severity") ? { severity: values.severity.trim() } : {}),
      };
    },
  },
  "procedure-create": {
    title: "New procedure",
    endpoint: { module: "club-knowledge-standard-operating-procedures", resource: "procedures" },
    fields: [
      text("title", "Procedure title", { required: true }),
      text("category", "Category", { required: true }),
      entityField("ownerId", "Owner (staff)", STAFF),
      text("contentRef", "Content reference"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        category: values.category.trim(),
        ...(values.ownerId ? { ownerId: values.ownerId } : {}),
        ...(opt(values, "contentRef") ? { contentRef: values.contentRef.trim() } : {}),
      };
    },
  },
  "checklist-create": {
    title: "New checklist",
    endpoint: { module: "club-knowledge-standard-operating-procedures", resource: "checklists" },
    fields: [
      text("title", "Checklist title", { required: true }),
      text("context", "Context"),
      jsonField("items", "Items (JSON object)", { placeholder: '{"item1": true}' }),
    ],
    build(values) {
      const items = parseJson(values.items, "Items");
      return {
        title: values.title.trim(),
        ...(opt(values, "context") ? { context: values.context.trim() } : {}),
        ...(items !== undefined ? { items } : {}),
      };
    },
  },
  "template-create": {
    title: "New template",
    endpoint: { module: "club-knowledge-standard-operating-procedures", resource: "templates" },
    fields: [
      text("title", "Template title", { required: true }),
      text("templateType", "Template type", { required: true }),
      text("contentRef", "Content reference"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        templateType: values.templateType.trim(),
        ...(opt(values, "contentRef") ? { contentRef: values.contentRef.trim() } : {}),
      };
    },
  },
  "club-document-create": {
    title: "New document",
    endpoint: { module: "club-knowledge-standard-operating-procedures", resource: "documents" },
    fields: [
      text("title", "Document title", { required: true }),
      text("docType", "Document type", { required: true }),
      entityField("ownerId", "Owner (staff)", STAFF),
      area("summary", "Summary"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        docType: values.docType.trim(),
        ...(values.ownerId ? { ownerId: values.ownerId } : {}),
        ...(opt(values, "summary") ? { summary: values.summary.trim() } : {}),
      };
    },
  },
  "board-report-create": {
    title: "New board report",
    endpoint: { module: "club-structure-hierarchy-governance", resource: "board-reports" },
    fields: [
      text("title", "Report title", { required: true }),
      day("periodStart", "Period start"),
      day("periodEnd", "Period end"),
      text("contentRef", "Content reference"),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(opt(values, "periodStart") ? { periodStart: values.periodStart } : {}),
        ...(opt(values, "periodEnd") ? { periodEnd: values.periodEnd } : {}),
        ...(opt(values, "contentRef") ? { contentRef: values.contentRef.trim() } : {}),
      };
    },
  },
  "org-change-create": {
    title: "New organisational change",
    endpoint: { module: "club-structure-hierarchy-governance", resource: "org-changes" },
    fields: [
      text("changeType", "Change type", { required: true }),
      area("description", "Description"),
      day("effectiveOn", "Effective on"),
    ],
    build(values) {
      return {
        changeType: values.changeType.trim(),
        ...(opt(values, "description") ? { description: values.description.trim() } : {}),
        ...(opt(values, "effectiveOn") ? { effectiveOn: values.effectiveOn } : {}),
      };
    },
  },
  "role-assignment-create": {
    title: "New role assignment",
    endpoint: { module: "club-structure-hierarchy-governance", resource: "role-assignments" },
    fields: [
      entityField("roleId", "Role", {
        module: "club-structure-hierarchy-governance",
        resource: "roles",
        labelKey: "name",
        idKey: "roleId",
      }, { required: true }),
      entityField("personId", "Person (staff)", STAFF, { required: true }),
      day("startsOn", "Starts on"),
      day("endsOn", "Ends on"),
    ],
    build(values) {
      return {
        roleId: values.roleId,
        personId: values.personId,
        ...(opt(values, "startsOn") ? { startsOn: values.startsOn } : {}),
        ...(opt(values, "endsOn") ? { endsOn: values.endsOn } : {}),
      };
    },
  },
  "academy-player-create": {
    title: "New academy player",
    endpoint: { module: "academy-youth-development", resource: "players" },
    fields: [
      text("firstName", "First name", { required: true }),
      text("lastName", "Last name", { required: true }),
      day("dateOfBirth", "Date of birth", { required: true }),
      selectField("gender", "Gender", [
        { value: "male", label: "Male" },
        { value: "female", label: "Female" },
        { value: "other", label: "Other" },
      ]),
      entityField("teamId", "Academy team", ACADEMY_TEAM),
    ],
    build(values) {
      return {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        dateOfBirth: values.dateOfBirth,
        ...(values.gender ? { gender: values.gender } : {}),
        ...(values.teamId ? { teamId: values.teamId } : {}),
      };
    },
  },
  "matchday-catering-create": {
    title: "New matchday catering entry",
    endpoint: { module: "nutrition-catering-management", resource: "matchday-catering" },
    fields: [
      entityField("fixtureId", "Fixture", FIXTURE, { required: true }),
      text("mealType", "Meal type", { required: true, placeholder: "e.g. pre-match, post-match" }),
      text("servingTime", "Serving time", { placeholder: "HH:MM" }),
    ],
    build(values) {
      return {
        fixtureId: values.fixtureId,
        mealType: values.mealType.trim(),
        ...(opt(values, "servingTime") ? { servingTime: values.servingTime.trim() } : {}),
      };
    },
  },
  "dependency-create": {
    title: "New cross-department dependency",
    endpoint: { module: "cross-department-dependency-engine", resource: "dependencies" },
    fields: [
      text("title", "Dependency title", { required: true }),
      entityField("fromTaskId", "From task", {
        module: "communication-internal-collaboration",
        resource: "action-items",
        labelKey: "title",
        idKey: "fromTaskId",
      }),
      entityField("toTaskId", "To task", {
        module: "communication-internal-collaboration",
        resource: "action-items",
        labelKey: "title",
        idKey: "toTaskId",
      }),
      entityField("departmentId", "Department", DEPARTMENT),
    ],
    build(values) {
      return {
        title: values.title.trim(),
        ...(values.fromTaskId ? { fromTaskId: values.fromTaskId } : {}),
        ...(values.toTaskId ? { toTaskId: values.toTaskId } : {}),
        ...(values.departmentId ? { departmentId: values.departmentId } : {}),
      };
    },
  },
};

export function getFormDefinition(formId) {
  return FORM_DEFINITIONS[formId] || null;
}
