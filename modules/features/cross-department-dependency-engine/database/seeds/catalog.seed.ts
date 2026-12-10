import type { Seed, SeedStatement } from "./seed.types.ts";

/**
 * Shared workflow event catalog. dep_event_types is club-scoped,
 * so the catalog is materialised per club when SeedContext.clubId
 * is provided. event_key is the stable cross-module identifier
 * other modules use when publishing occurrences.
 */
const EVENT_TYPES = [
  { key: "matchday.fixture.confirmed", title: "Fixture confirmed" },
  { key: "matchday.fixture.postponed", title: "Fixture postponed" },
  { key: "matchday.lineup.published", title: "Lineup published" },
  { key: "player.injury.reported", title: "Player injury reported" },
  { key: "player.transfer.completed", title: "Player transfer completed" },
  { key: "contract.signed", title: "Contract signed" },
  { key: "registration.approved", title: "Registration approved" },
  { key: "safeguarding.case.opened", title: "Safeguarding case opened" },
] as const;

/**
 * Default dependency rules mapping shared events to the
 * downstream departmental work they trigger. department_id is
 * left NULL because departments live in department-management;
 * task_template carries the human-readable instruction.
 */
const RULES = [
  {
    title: "Matchday operations readiness",
    eventKey: "matchday.fixture.confirmed",
    taskTemplate:
      "Confirm venue, officials, kit and transport readiness for the fixture.",
  },
  {
    title: "Broadcast and media coverage",
    eventKey: "matchday.fixture.confirmed",
    taskTemplate:
      "Schedule broadcast, photography and matchday content coverage.",
  },
  {
    title: "Fixture change comms",
    eventKey: "matchday.fixture.postponed",
    taskTemplate:
      "Notify members, staff and ticket holders of the postponement.",
  },
  {
    title: "Medical and safeguarding review",
    eventKey: "player.injury.reported",
    taskTemplate:
      "Open a medical review and update the player availability register.",
  },
  {
    title: "Squad registration update",
    eventKey: "player.transfer.completed",
    taskTemplate:
      "Update squad lists, contracts register and competition entries.",
  },
  {
    title: "Onboarding workflow",
    eventKey: "registration.approved",
    taskTemplate:
      "Start player onboarding: kit issue, safeguarding checks and intro session.",
  },
] as const;

export const seed: Seed = {
  id: "dependency-catalog",
  name: "Dependency engine catalog (event types + default rules)",
  statements: (ctx): SeedStatement[] => {
    if (!ctx.clubId) {
      return [];
    }

    const statements: SeedStatement[] = EVENT_TYPES.map((type) => ({
      text: `INSERT INTO dep_event_types
               (club_id, title, event_key, source_module, status)
             VALUES ($1, $2, $3, 'cross-department-dependency-engine', 'active')
             ON CONFLICT DO NOTHING`,
      params: [ctx.clubId, type.title, type.key],
    }));

    for (const rule of RULES) {
      statements.push({
        text: `INSERT INTO dep_dependency_rules
                 (club_id, title, event_type_id, task_template, status)
               SELECT $1, $2, et.id, $3, 'active'
               FROM dep_event_types et
               WHERE et.club_id = $1 AND et.event_key = $4
               ON CONFLICT DO NOTHING`,
        params: [
          ctx.clubId,
          rule.title,
          rule.taskTemplate,
          rule.eventKey,
        ],
      });
    }

    return statements;
  },
};
