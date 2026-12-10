export const AIOPS_EVENT_NAMES = {
  agents: {
    created: "aiops.agents.created",
    updated: "aiops.agents.updated",
    disabled: "aiops.agents.disabled",
    enabled: "aiops.agents.enabled",
  },
  briefings: {
    created: "aiops.briefings.created",
    updated: "aiops.briefings.updated",
    requested: "aiops.briefings.requested",
    ready: "aiops.briefings.ready",
  },
  queries: {
    created: "aiops.queries.created",
    updated: "aiops.queries.updated",
    received: "aiops.queries.received",
    answered: "aiops.queries.answered",
    refused: "aiops.queries.refused",
  },
  suggestions: {
    created: "aiops.suggestions.created",
    updated: "aiops.suggestions.updated",
    proposed: "aiops.suggestions.proposed",
    accepted: "aiops.suggestions.accepted",
    rejected: "aiops.suggestions.rejected",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type AiopsEventName =
  DeepValueOf<typeof AIOPS_EVENT_NAMES>;
