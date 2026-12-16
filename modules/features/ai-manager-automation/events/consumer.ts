// Automation rule engine consumer.
//
// Registered on the SharedConsumerRegistry so every domain event
// relayed through the shared outbox is evaluated against the club's
// enabled automation rules. The engine is idempotent (dedupe_key
// on workflow runs) and never throws into the dispatch loop.
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type {
  ConsumerRegistration,
  DomainEventEnvelope,
} from "../../../shared/events/index.ts";
import { evaluateDomainEvent } from "../services/rule-engine.ts";

export const AUTOMATION_CONSUMER_ID = "ai-manager-automation.rule-engine";

export function automationConsumerRegistration(
  db: SqlClient,
): ConsumerRegistration {
  return {
    id: AUTOMATION_CONSUMER_ID,
    // Evaluate every domain event; rules decide which ones matter.
    pattern: "*",
    handler: async (event: DomainEventEnvelope) => {
      await evaluateDomainEvent(db, event);
    },
  };
}
