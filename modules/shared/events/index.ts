export {
  domainEventSchema,
  createDomainEvent,
  parseDomainEvent,
  eventNameMatches,
  configureEventIds,
} from "./envelope.ts";
export type {
  DomainEventEnvelope,
  DomainEventMeta,
} from "./envelope.ts";
export { EVENT_CATALOG } from "./event-catalog.ts";
export type { ModuleEventCatalogEntry } from "./event-catalog.ts";
export {
  appendOutboxEvent,
  outboxRowToEvent,
  assertOutboxTable,
  nextAttemptDelayMs,
  isDeadLetter,
  DEFAULT_RETRY_POLICY,
} from "./outbox.ts";
export type { RetryPolicy } from "./outbox.ts";
export {
  SharedConsumerRegistry,
  dispatchDomainEvent,
} from "./consumer.ts";
export type {
  ConsumerRegistration,
  DispatchOutcome,
  EventHandler,
} from "./consumer.ts";
