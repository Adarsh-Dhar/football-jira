import type { Seed } from "./seed.types.ts";

const EVENT_TYPES = [
  { key: "camp", label: "Camp" },
  { key: "tournament", label: "Tournament" },
  { key: "parent_meeting", label: "Parent Meeting" },
  { key: "trial", label: "Trial Session" },
  { key: "showcase", label: "Showcase" },
  { key: "social", label: "Social Event" },
  { key: "education", label: "Educational Workshop" },
] as const;

/** Academy event classifications (global reference data). */
export const seed: Seed = {
  id: "event-types",
  name: "Event types",
  statements: EVENT_TYPES.map((type, index) => ({
    text: `INSERT INTO academy_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'event_type', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [type.key, type.label, index],
  })),
};
