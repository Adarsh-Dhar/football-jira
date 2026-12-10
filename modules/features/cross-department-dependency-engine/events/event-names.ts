export const DEPENDENCY_ENGINE_EVENT_NAMES = {
  eventTypes: {
    created: "dep.event_type.created",
    updated: "dep.event_type.updated",
    statusChanged: "dep.event_type.status_changed",
  },
  dependencyRules: {
    created: "dep.dependency_rule.created",
    updated: "dep.dependency_rule.updated",
    activated: "dep.dependency_rule.activated",
    retired: "dep.dependency_rule.retired",
  },
  dependencies: {
    created: "dep.dependency.created",
    updated: "dep.dependency.updated",
    resolved: "dep.dependency.resolved",
    blocked: "dep.dependency.blocked",
  },
  occurrences: {
    received: "dep.occurrence.received",
    updated: "dep.occurrence.updated",
    dispatched: "dep.occurrence.dispatched",
    dispatchFailed: "dep.occurrence.dispatch_failed",
    retried: "dep.occurrence.retried",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type DependencyEngineEventName =
  DeepValueOf<typeof DEPENDENCY_ENGINE_EVENT_NAMES>;
