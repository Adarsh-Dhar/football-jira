import type { DependencyEngineDomainEvent } from "./event.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";

export interface EventOutboxRecord {
  id: string;
  event: DependencyEngineDomainEvent;
  attempts: number;
}

export interface EventOutboxRepository {
  /**
   * Insert the event into the outbox.
   * Pass the same database transaction used for the
   * corresponding business-data change.
   */
  append(
    event: DependencyEngineDomainEvent,
    transaction?: unknown,
  ): Promise<void>;

  /**
   * Implement using an atomic claim/lease operation
   * so multiple workers do not process the same record.
   */
  claimPending(input: {
    workerId: string;
    batchSize: number;
    leaseMs: number;
  }): Promise<EventOutboxRecord[]>;

  markDispatched(id: string): Promise<void>;

  markFailed(input: {
    id: string;
    error: string;
    retryable: boolean;
  }): Promise<void>;
}

export class EventOutboxRelay {
  constructor(
    private readonly repository: EventOutboxRepository,
    private readonly dispatcher: EventDispatcher,
    private readonly workerId: string,
    private readonly maximumAttempts = 10,
  ) {}

  async runOnce(batchSize = 25): Promise<{
    processed: number;
    failed: number;
  }> {
    const records = await this.repository.claimPending({
      workerId: this.workerId,
      batchSize,
      leaseMs: 60_000,
    });

    let processed = 0;
    let failed = 0;

    for (const record of records) {
      try {
        await this.dispatcher.dispatch(record.event);
        await this.repository.markDispatched(record.id);
        processed += 1;
      } catch (error) {
        failed += 1;

        await this.repository.markFailed({
          id: record.id,
          error:
            error instanceof Error
              ? error.message
              : "Unknown event dispatch failure",
          retryable: record.attempts + 1 < this.maximumAttempts,
        });
      }
    }

    return { processed, failed };
  }
}
