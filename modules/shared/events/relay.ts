// Central shared event relay.
//
// One relay drains EVERY module outbox (OUTBOX_SOURCES) and
// delivers each event to the SharedConsumerRegistry - the shared
// consumers that cut across departments (shared audit today,
// tasks/calendar/notifications in later phases). Module relays
// keep owning their own consumers and their own published_at /
// status columns; this relay never writes to producer outbox
// tables.
//
// Per-row state lives in shared_event_relay_attempts (claims,
// backoff) and shared_event_relay_log (terminal outcomes), so:
//   - a row is dispatched to shared consumers at most once per
//     consumer (processed_events claims inside dispatchDomainEvent),
//   - failures retry with the shared exponential backoff policy,
//   - events that exhaust the policy land in
//     shared_event_dead_letters via dispatchDomainEvent,
//   - malformed envelopes are dead-lettered immediately under the
//     "shared-relay:transport" consumer,
//   - concurrent relays cannot double-claim a row (the claim is a
//     single INSERT ... ON CONFLICT DO UPDATE ... WHERE).
//
// The relay is tenant-scoped: runOnce(clubId) only sees that
// club's outbox rows (explicit club_id filter plus RLS when the
// caller wraps the call in runWithClubContext).
import type { SqlClient } from "../eligibility/sql-client.ts";
import {
  outboxRowToEvent,
  nextAttemptDelayMs,
  DEFAULT_RETRY_POLICY,
  type RetryPolicy,
} from "./outbox.ts";
import {
  SharedConsumerRegistry,
  dispatchDomainEvent,
} from "./consumer.ts";
import {
  assertOutboxSource,
  OUTBOX_SOURCES,
  type OutboxSource,
} from "./outbox-sources.ts";
import type { DomainEventEnvelope } from "./envelope.ts";

export interface SharedRelayOptions {
  /** Outbox rows claimed per source per tick. Default 50. */
  batchSize?: number;
  /** Lease a claim holds before another worker may retake it. */
  claimLeaseMs?: number;
  policy?: RetryPolicy;
  workerId?: string;
  sources?: readonly OutboxSource[];
}

export interface SharedRelayStats {
  scanned: number;
  delivered: number;
  skipped: number;
  failed: number;
  deadLettered: number;
  malformed: number;
  contended: number;
  perSource: Record<
    string,
    { scanned: number; delivered: number; failed: number }
  >;
}

export interface SharedRelayMetrics extends SharedRelayStats {
  ticks: number;
  startedAt: string;
}

interface OutboxRow {
  id: string;
  club_id: string | null;
  event_name: string | null;
  payload: unknown;
  attempts?: number;
}

const EMPTY_SOURCE_STATS = () => ({
  scanned: 0,
  delivered: 0,
  failed: 0,
});

export class SharedEventRelay {
  private readonly db: SqlClient;
  private readonly registry: SharedConsumerRegistry;
  private readonly batchSize: number;
  private readonly claimLeaseMs: number;
  private readonly policy: RetryPolicy;
  private readonly workerId: string;
  private readonly sources: readonly OutboxSource[];
  private readonly metrics: SharedRelayMetrics = {
    ticks: 0,
    startedAt: new Date().toISOString(),
    scanned: 0,
    delivered: 0,
    skipped: 0,
    failed: 0,
    deadLettered: 0,
    malformed: 0,
    contended: 0,
    perSource: {},
  };

  constructor(
    db: SqlClient,
    registry: SharedConsumerRegistry,
    options: SharedRelayOptions = {},
  ) {
    this.db = db;
    this.registry = registry;
    this.batchSize = options.batchSize ?? 50;
    this.claimLeaseMs = options.claimLeaseMs ?? 60_000;
    this.policy = options.policy ?? DEFAULT_RETRY_POLICY;
    this.workerId = options.workerId ?? `shared-relay-${process.pid}`;
    this.sources = (options.sources ?? OUTBOX_SOURCES).map(
      assertOutboxSource,
    );
  }

  /** Cumulative counters since this relay was constructed. */
  getMetrics(): SharedRelayMetrics {
    return this.metrics;
  }

  /**
   * Drain pending outbox rows for one club. Returns per-tick
   * stats; cumulative counters are available via getMetrics().
   */
  async runOnce(clubId: string): Promise<SharedRelayStats> {
    const stats: SharedRelayStats = {
      scanned: 0,
      delivered: 0,
      skipped: 0,
      failed: 0,
      deadLettered: 0,
      malformed: 0,
      contended: 0,
      perSource: {},
    };

    for (const source of this.sources) {
      const src = (stats.perSource[source.table] = EMPTY_SOURCE_STATS());
      const rows = await this.scan(source, clubId);
      for (const row of rows) {
        stats.scanned += 1;
        src.scanned += 1;
        try {
          await this.processRow(source, row, clubId, stats, src);
        } catch {
          // Unexpected failure (e.g. db error): the claim lease
          // expires and a later tick retries the row.
          stats.failed += 1;
          src.failed += 1;
        }
      }
    }

    this.metrics.ticks += 1;
    this.metrics.scanned += stats.scanned;
    this.metrics.delivered += stats.delivered;
    this.metrics.skipped += stats.skipped;
    this.metrics.failed += stats.failed;
    this.metrics.deadLettered += stats.deadLettered;
    this.metrics.malformed += stats.malformed;
    this.metrics.contended += stats.contended;
    for (const [table, s] of Object.entries(stats.perSource)) {
      const m = (this.metrics.perSource[table] ??= EMPTY_SOURCE_STATS());
      m.scanned += s.scanned;
      m.delivered += s.delivered;
      m.failed += s.failed;
    }
    return stats;
  }

  /**
   * Rows awaiting shared delivery: never logged, and either never
   * attempted or due for retry (not claimed, backoff elapsed).
   * Producer columns are only read - never written.
   */
  private async scan(
    source: OutboxSource,
    clubId: string,
  ): Promise<OutboxRow[]> {
    const result = await this.db.query<OutboxRow>(
      `SELECT t.id, t.club_id, t.${source.eventColumn} AS event_name,
              t.payload
         FROM ${source.table} t
        WHERE t.club_id = $1
          AND NOT EXISTS (
            SELECT 1 FROM shared_event_relay_log l
             WHERE l.source_table = $2 AND l.row_id = t.id
          )
          AND NOT EXISTS (
            SELECT 1 FROM shared_event_relay_attempts a
             WHERE a.source_table = $2 AND a.row_id = t.id
               AND (a.next_attempt_at > now()
                    OR a.claimed_until > now())
          )
        ORDER BY t.created_at, t.id
        LIMIT $3`,
      [clubId, source.table, this.batchSize],
    );
    return result.rows;
  }

  /**
   * Atomically claim the row for this worker, dispatch to shared
   * consumers, then either log it terminal or schedule the next
   * retry. Only one worker can hold a claim at a time.
   */
  private async processRow(
    source: OutboxSource,
    row: OutboxRow,
    clubId: string,
    stats: SharedRelayStats,
    src: { scanned: number; delivered: number; failed: number },
  ): Promise<void> {
    const claim = await this.db.query<{ attempts: number }>(
      `INSERT INTO shared_event_relay_attempts
         (source_table, row_id, club_id, attempts, next_attempt_at,
          claimed_until, claimed_by)
       VALUES ($1, $2, $3, 0, now(),
               now() + ($4::int || ' milliseconds')::interval, $5)
       ON CONFLICT (source_table, row_id) DO UPDATE
         SET claimed_until = now() + ($4::int || ' milliseconds')::interval,
             claimed_by = $5,
             updated_at = now()
         WHERE shared_event_relay_attempts.next_attempt_at <= now()
           AND (shared_event_relay_attempts.claimed_until IS NULL
                OR shared_event_relay_attempts.claimed_until < now())
       RETURNING attempts`,
      [source.table, row.id, clubId, this.claimLeaseMs, this.workerId],
    );
    const attemptsSoFar = claim.rows[0]?.attempts;
    if (attemptsSoFar === undefined) {
      stats.contended += 1;
      return;
    }

    const event = outboxRowToEvent({
      event_name: row.event_name ?? undefined,
      payload: row.payload,
    });

    if (!event) {
      await this.deadLetterTransport(source, row, clubId);
      await this.complete(source, row, clubId, null, "malformed");
      stats.malformed += 1;
      return;
    }

    const outcome = await dispatchDomainEvent(this.registry, event, {
      db: this.db,
      policy: this.policy,
      attemptsSoFar,
    });

    stats.delivered += outcome.delivered;
    stats.skipped += outcome.skipped;
    stats.failed += outcome.failed;
    stats.deadLettered += outcome.deadLettered;
    src.delivered += outcome.delivered;

    const pendingFailures = outcome.failed - outcome.deadLettered;
    if (pendingFailures === 0) {
      const result =
        outcome.delivered > 0
          ? "delivered"
          : outcome.deadLettered > 0
            ? "dead_lettered"
            : "no_consumers";
      await this.complete(source, row, clubId, event, result, {
        delivered: outcome.delivered,
        skipped: outcome.skipped,
        deadLettered: outcome.deadLettered,
      });
      return;
    }

    // Retryable failure: back off and release the claim. The update
    // is conditional on this worker still owning the claim - if the
    // lease expired mid-dispatch and another worker retook the row,
    // this worker must not touch the new owner's attempt record.
    const delay = nextAttemptDelayMs(this.policy, attemptsSoFar);
    const backoff = await this.db.query<{ row_id: string }>(
      `UPDATE shared_event_relay_attempts
          SET attempts = attempts + 1,
              next_attempt_at = now() + ($3::int || ' milliseconds')::interval,
              last_error = $4,
              claimed_until = NULL,
              claimed_by = NULL,
              updated_at = now()
        WHERE source_table = $1 AND row_id = $2
          AND claimed_by = $5
        RETURNING row_id`,
      [
        source.table,
        row.id,
        delay,
        `dispatch failed for ${event.eventName} ` +
          `(${outcome.failed} consumer failure(s), ` +
          `${outcome.deadLettered} dead-lettered)`,
        this.workerId,
      ],
    );
    if (backoff.rows.length === 0) {
      // Claim was lost while dispatching: another worker owns the
      // attempt record now and will schedule its own retry, so this
      // worker must not touch it. The dispatch outcomes above are
      // still real and stay counted.
      return;
    }
    src.failed += 1;
  }

  /** Terminal state: log the row and drop its attempt record. */
  private async complete(
    source: OutboxSource,
    row: OutboxRow,
    clubId: string,
    event: DomainEventEnvelope | null,
    outcome: "delivered" | "no_consumers" | "dead_lettered" | "malformed",
    detail?: Record<string, unknown>,
  ): Promise<void> {
    await this.db.query(
      `INSERT INTO shared_event_relay_log
         (source_table, row_id, club_id, event_id, event_name,
          outcome, detail)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       ON CONFLICT (source_table, row_id) DO NOTHING`,
      [
        source.table,
        row.id,
        clubId,
        event?.eventId ?? null,
        event?.eventName ?? row.event_name ?? null,
        outcome,
        detail ? JSON.stringify(detail) : null,
      ],
    );
    // Only remove the attempt record while this worker still owns
    // it (or it predates claimed_by). If the lease expired mid-run
    // and another worker reclaimed the row, deleting it would
    // orphan the new owner's bookkeeping.
    await this.db.query(
      `DELETE FROM shared_event_relay_attempts
        WHERE source_table = $1 AND row_id = $2
          AND (claimed_by = $3 OR claimed_by IS NULL)`,
      [source.table, row.id, this.workerId],
    );
  }

  /**
   * Malformed envelopes can never satisfy the schema, so they are
   * dead-lettered immediately instead of burning retries.
   */
  private async deadLetterTransport(
    source: OutboxSource,
    row: OutboxRow,
    clubId: string,
  ): Promise<void> {
    await this.db.query(
      `INSERT INTO shared_event_dead_letters
         (club_id, consumer, event_id, event_name, payload,
          attempts, last_error)
       VALUES ($1, $2, $3, $4, $5::jsonb, 1, $6)`,
      [
        clubId,
        "shared-relay:transport",
        `${source.table}:${row.id}`,
        row.event_name ?? null,
        JSON.stringify(row.payload ?? null),
        "outbox row payload is not a valid domain event envelope",
      ],
    );
  }
}
