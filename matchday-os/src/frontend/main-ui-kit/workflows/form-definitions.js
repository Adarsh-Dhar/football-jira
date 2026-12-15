// Structured create/edit form definitions for the dedicated screens.
//
// Each definition mirrors fields that already exist on the backend
// request schemas. `entity` fields render a dropdown populated from a
// real list endpoint so users never copy UUIDs by hand. `build`
// converts raw form values into the JSON body POSTed to createPath.

export const FORM_DEFINITIONS = {
  "player-create": {
    title: "New player",
    endpoint: { module: "squad-player-coordination", resource: "players" },
    fields: [
      { name: "fullName", label: "Full name", type: "text", required: true },
      { name: "squadNumber", label: "Squad number", type: "number" },
      { name: "position", label: "Position", type: "text" },
      { name: "dateOfBirth", label: "Date of birth", type: "date" },
      { name: "nationality", label: "Nationality", type: "text" },
    ],
    build(values) {
      return {
        fullName: values.fullName.trim(),
        ...(values.squadNumber !== "" && values.squadNumber !== undefined
          ? { squadNumber: Number(values.squadNumber) }
          : {}),
        ...(values.position ? { position: values.position.trim() } : {}),
        ...(values.dateOfBirth ? { dateOfBirth: values.dateOfBirth } : {}),
        ...(values.nationality ? { nationality: values.nationality.trim() } : {}),
      };
    },
  },

  "fixture-create": {
    title: "New fixture",
    endpoint: { module: "fixture-matchweek-manager", resource: "fixtures" },
    fields: [
      {
        name: "competitionId",
        label: "Competition",
        type: "entity",
        required: true,
        entity: {
          module: "fixture-matchweek-manager",
          resource: "competitions",
          labelKey: "name",
        },
      },
      { name: "opponent", label: "Opponent", type: "text", required: true },
      { name: "kickoffAt", label: "Kick-off", type: "datetime-local", required: true },
      { name: "venue", label: "Venue", type: "text" },
      {
        name: "homeAway",
        label: "Home / away",
        type: "select",
        required: true,
        options: [
          { label: "Home", value: "home" },
          { label: "Away", value: "away" },
        ],
      },
    ],
    build(values) {
      const kickoffAt = values.kickoffAt ? new Date(values.kickoffAt).toISOString() : null;
      if (!kickoffAt) throw new Error("A valid kick-off date and time is required.");
      return {
        competitionId: values.competitionId,
        opponent: values.opponent.trim(),
        kickoffAt,
        ...(values.venue ? { venue: values.venue.trim() } : {}),
        homeAway: values.homeAway,
      };
    },
  },

  "injury-create": {
    title: "New injury case",
    endpoint: { module: "injury-management-rehabilitation", resource: "injuries" },
    fields: [
      {
        name: "playerId",
        label: "Player",
        type: "entity",
        required: true,
        entity: {
          module: "squad-player-coordination",
          resource: "players",
          labelKey: "fullName",
        },
      },
      { name: "occurredOn", label: "Occurred on", type: "date", required: true },
      { name: "location", label: "Body location", type: "text" },
      {
        name: "classificationRef",
        label: "Injury classification",
        type: "entity",
        entity: {
          module: "injury-management-rehabilitation",
          resource: "reports",
          labelKey: "title",
        },
      },
    ],
    build(values) {
      return {
        playerId: values.playerId,
        occurredOn: values.occurredOn,
        ...(values.location ? { location: values.location.trim() } : {}),
        ...(values.classificationRef ? { classificationRef: values.classificationRef } : {}),
      };
    },
  },

  "suspension-create": {
    title: "New suspension",
    endpoint: { module: "suspension-player-eligibility-management", resource: "suspensions" },
    fields: [
      {
        name: "playerId",
        label: "Player",
        type: "entity",
        required: true,
        entity: {
          module: "squad-player-coordination",
          resource: "players",
          labelKey: "fullName",
        },
      },
      {
        name: "competitionId",
        label: "Competition",
        type: "entity",
        entity: {
          module: "fixture-matchweek-manager",
          resource: "competitions",
          labelKey: "name",
        },
      },
      { name: "competition", label: "Competition name", type: "text" },
      { name: "reason", label: "Reason", type: "textarea" },
      { name: "matchesBanned", label: "Matches banned", type: "number", required: true },
    ],
    build(values) {
      return {
        playerId: values.playerId,
        ...(values.competitionId ? { competitionId: values.competitionId } : {}),
        ...(values.competition ? { competition: values.competition.trim() } : {}),
        ...(values.reason ? { reason: values.reason.trim() } : {}),
        matchesBanned: Number(values.matchesBanned || 0),
      };
    },
  },

  "session-create": {
    title: "New training session",
    endpoint: { module: "coaching-training-management", resource: "sessions" },
    fields: [
      { name: "title", label: "Session title", type: "text", required: true },
      { name: "sessionDate", label: "Session date", type: "date", required: true },
      { name: "startTime", label: "Start time", type: "time" },
      { name: "location", label: "Location", type: "text" },
      { name: "focus", label: "Session focus", type: "textarea" },
    ],
    build(values) {
      return {
        title: values.title.trim(),
        sessionDate: values.sessionDate,
        ...(values.startTime ? { startTime: values.startTime } : {}),
        ...(values.location ? { location: values.location.trim() } : {}),
        ...(values.focus ? { focus: values.focus.trim() } : {}),
      };
    },
  },

  "contract-create": {
    title: "New contract",
    endpoint: { module: "contracts-transfers-registration", resource: "contracts" },
    fields: [
      { name: "title", label: "Contract title", type: "text", required: true },
      {
        name: "playerId",
        label: "Player",
        type: "entity",
        required: true,
        entity: {
          module: "squad-player-coordination",
          resource: "players",
          labelKey: "fullName",
        },
      },
      { name: "startsOn", label: "Starts on", type: "date", required: true },
      { name: "expiresOn", label: "Expires on", type: "date" },
      { name: "documentKey", label: "Document reference", type: "text" },
    ],
    build(values) {
      return {
        title: values.title.trim(),
        playerId: values.playerId,
        startsOn: values.startsOn,
        ...(values.expiresOn ? { expiresOn: values.expiresOn } : {}),
        ...(values.documentKey ? { documentKey: values.documentKey.trim() } : {}),
      };
    },
  },

  "purchase-request-create": {
    title: "New purchase request",
    endpoint: { module: "finance-budgets-club-expenditure", resource: "purchase-requests" },
    fields: [
      { name: "title", label: "Request title", type: "text", required: true },
      { name: "amount", label: "Amount", type: "number", required: true },
      {
        name: "requesterId",
        label: "Requester (staff)",
        type: "entity",
        entity: {
          module: "staff-management-human-resources",
          resource: "staff",
          labelKey: "fullName",
        },
      },
      {
        name: "budgetId",
        label: "Budget",
        type: "entity",
        required: true,
        entity: {
          module: "finance-budgets-club-expenditure",
          resource: "budgets",
          labelKey: "name",
        },
      },
    ],
    build(values) {
      return {
        title: values.title.trim(),
        amount: Number(values.amount || 0),
        ...(values.requesterId ? { requesterId: values.requesterId } : {}),
        budgetId: values.budgetId,
      };
    },
  },

  "staff-create": {
    title: "New staff member",
    endpoint: { module: "staff-management-human-resources", resource: "staff" },
    fields: [
      { name: "fullName", label: "Full name", type: "text", required: true },
      { name: "role", label: "Role", type: "text", required: true },
      {
        name: "departmentId",
        label: "Department",
        type: "entity",
        entity: {
          module: "department-management",
          resource: "departments",
          labelKey: "name",
        },
      },
      { name: "startDate", label: "Start date", type: "date" },
    ],
    build(values) {
      return {
        fullName: values.fullName.trim(),
        role: values.role.trim(),
        ...(values.departmentId ? { departmentId: values.departmentId } : {}),
        ...(values.startDate ? { startDate: values.startDate } : {}),
      };
    },
  },
};

export function getFormDefinition(formId) {
  return FORM_DEFINITIONS[formId] || null;
}
