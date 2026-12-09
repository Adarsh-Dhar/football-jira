import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  duplicateTrialApplication,
  trialMissingFeedback,
  trialNotFound,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import {
  createPlayerEvent,
  createTrialEvent,
} from "../events/index.ts";
import { PlayerRepository, toPlayer } from "../repositories/player.repository.ts";
import {
  TrialRepository,
  toTrial,
  toTrialFeedback,
} from "../repositories/trial.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const TRIAL_STATUSES = [
  "applied",
  "invited",
  "attended",
  "offered",
  "rejected",
  "withdrawn",
] as const;

const DECISIONS = ["approved", "rejected", "waitlisted"] as const;

export interface TrialListQuery {
  status?: string;
  decision?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateTrialApplicationInput {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  guardianName: string;
  guardianEmail: string;
  guardianPhone?: string;
  notes?: string;
}

export interface ScheduleTrialInput {
  scheduledAt: string;
  location?: string;
  evaluatorIds?: string[];
}

export interface TrialFeedbackInput {
  scores?: Record<string, number>;
  notes?: string;
  source?: string;
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "trial",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function splitName(fullName: string): {
  firstName: string;
  lastName: string;
} {
  const parts = fullName.trim().split(/\s+/);
  return {
    firstName: parts[0] ?? fullName,
    lastName: parts.slice(1).join(" ") || parts[0] || fullName,
  };
}

export class TrialService {
  private readonly trials: TrialRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.trials = new TrialRepository(db);
    this.players = new PlayerRepository(db);
  }

  async createApplication(
    clubId: string,
    input: CreateTrialApplicationInput,
    correlationId?: string,
  ) {
    const duplicate = await this.trials.findDuplicateApplication(
      clubId,
      input.guardianEmail,
    );
    if (duplicate) {
      throw duplicateTrialApplication({
        trialId: duplicate.id,
        email: input.guardianEmail,
      });
    }

    const trial = await withTransaction(this.db, async (tx) => {
      const repo = new TrialRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.createApplication({
        clubId,
        firstName: input.firstName,
        lastName: input.lastName,
        dateOfBirth: input.dateOfBirth,
        guardianName: input.guardianName,
        guardianEmail: input.guardianEmail,
        guardianPhone: input.guardianPhone,
        notes: input.notes,
      });

      await outbox.append(
        createTrialEvent(
          "applicationReceived",
          toTrial(row),
          domainEventMeta(clubId, undefined, row.id, correlationId),
        ),
      );
      return row;
    });

    return toTrial(trial);
  }

  async list(clubId: string, query: TrialListQuery) {
    const { rows, total } = await this.trials.list(clubId, {
      status: query.status,
      decision: query.decision,
      search: query.search,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toTrial),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async get(clubId: string, trialId: string) {
    const trial = await this.trials.findById(clubId, trialId);
    if (!trial) {
      throw trialNotFound(trialId);
    }
    const feedback = await this.trials.listFeedback(
      clubId,
      trialId,
    );

    return {
      ...toTrial(trial),
      feedback: feedback.map(toTrialFeedback),
    };
  }

  async schedule(
    clubId: string,
    actorId: string | undefined,
    trialId: string,
    input: ScheduleTrialInput,
    correlationId?: string,
  ) {
    const trial = await this.trials.findById(clubId, trialId);
    if (!trial) {
      throw trialNotFound(trialId);
    }
    if (
      !["applied", "invited"].includes(trial.status)
    ) {
      throw new HttpError(
        400,
        `Cannot schedule a trial in status '${trial.status}'`,
        { code: "validation_error" },
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TrialRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, trialId, {
        scheduledAt: input.scheduledAt,
        evaluatorIds: input.evaluatorIds,
        status: "invited",
      });
      if (!row) {
        throw trialNotFound(trialId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        trialId,
        correlationId,
      );
      await outbox.append(
        createTrialEvent(
          trial.scheduled_at ? "rescheduled" : "scheduled",
          {
            trialId,
            scheduledAt: input.scheduledAt,
            evaluatorIds: input.evaluatorIds ?? [],
          },
          meta,
        ),
      );
      return row;
    });

    return toTrial(updated);
  }

  async recordFeedback(
    clubId: string,
    actorId: string | undefined,
    trialId: string,
    source: "scout" | "coach",
    input: TrialFeedbackInput,
    correlationId?: string,
  ) {
    if (!actorId) {
      throw new HttpError(400, "Assessor identity is required", {
        code: "validation_error",
      });
    }

    const trial = await this.trials.findById(clubId, trialId);
    if (!trial) {
      throw trialNotFound(trialId);
    }
    if (["rejected", "offered", "withdrawn"].includes(trial.status)) {
      throw new HttpError(
        400,
        `Cannot record feedback for a trial in status '${trial.status}'`,
        { code: "validation_error" },
      );
    }

    const feedback = await withTransaction(this.db, async (tx) => {
      const repo = new TrialRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.addFeedback({
        clubId,
        trialId,
        assessorId: actorId,
        scores: input.scores,
        notes: input.notes,
        source,
      });

      // Feedback implies the candidate attended.
      if (trial.status === "invited" || trial.status === "applied") {
        await repo.update(clubId, trialId, { status: "attended" });
      }

      await outbox.append(
        createTrialEvent(
          "feedbackSubmitted",
          {
            trialId,
            feedbackId: row.id,
            source,
            assessorId: actorId,
          },
          domainEventMeta(
            clubId,
            actorId,
            trialId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toTrialFeedback(feedback);
  }

  async recordDecision(
    clubId: string,
    actorId: string | undefined,
    trialId: string,
    decision: string,
    notes?: string,
    correlationId?: string,
  ) {
    if (!DECISIONS.includes(decision as never)) {
      throw new HttpError(400, `Unknown decision: ${decision}`, {
        code: "validation_error",
      });
    }

    const trial = await this.trials.findById(clubId, trialId);
    if (!trial) {
      throw trialNotFound(trialId);
    }

    const feedbackCount = await this.trials.countFeedback(
      clubId,
      trialId,
    );
    if (feedbackCount === 0 && decision !== "rejected") {
      throw trialMissingFeedback(trialId);
    }

    const status =
      decision === "approved"
        ? "offered"
        : decision === "rejected"
          ? "rejected"
          : trial.status === "attended"
            ? "attended"
            : "attended";

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TrialRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, trialId, {
        status,
        outcome: decision,
        outcomeNotes: notes ?? null,
      });
      if (!row) {
        throw trialNotFound(trialId);
      }

      await outbox.append(
        createTrialEvent(
          "decisionRecorded",
          {
            trialId,
            decision,
            status,
            notes,
          },
          domainEventMeta(
            clubId,
            actorId,
            trialId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toTrial(updated);
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    trialId: string,
    correlationId?: string,
  ) {
    return this.recordDecision(
      clubId,
      actorId,
      trialId,
      "approved",
      undefined,
      correlationId,
    );
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    trialId: string,
    notes?: string,
    correlationId?: string,
  ) {
    return this.recordDecision(
      clubId,
      actorId,
      trialId,
      "rejected",
      notes,
      correlationId,
    );
  }

  async convertToPlayer(
    clubId: string,
    actorId: string | undefined,
    trialId: string,
    correlationId?: string,
  ) {
    const trial = await this.trials.findById(clubId, trialId);
    if (!trial) {
      throw trialNotFound(trialId);
    }
    if (trial.player_id) {
      throw new HttpError(409, "Trial already converted to a player", {
        code: "conflict",
      });
    }
    if (trial.status !== "offered") {
      throw new HttpError(
        400,
        "Only offered trials can be converted to players",
        { code: "validation_error" },
      );
    }

    const { firstName, lastName } = splitName(trial.applicant_name);

    const result = await withTransaction(this.db, async (tx) => {
      const trialRepo = new TrialRepository(tx);
      const playerRepo = new PlayerRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const player = await playerRepo.create({
        clubId,
        firstName,
        lastName,
        dateOfBirth:
          trial.date_of_birth instanceof Date
            ? trial.date_of_birth.toISOString().slice(0, 10)
            : String(trial.date_of_birth).slice(0, 10),
        status: "trial",
      });

      const meta = domainEventMeta(
        clubId,
        actorId,
        trialId,
        correlationId,
      );

      await outbox.append(
        createPlayerEvent("created", toPlayer(player), {
          clubId,
          aggregateType: "player",
          aggregateId: player.id,
          correlationId: meta.correlationId,
          actorId,
        }),
      );

      const updated = await trialRepo.update(clubId, trialId, {
        playerId: player.id,
      });

      await outbox.append(
        createTrialEvent(
          "convertedToPlayer",
          { trialId, playerId: player.id },
          meta,
        ),
      );

      return { trial: updated, player };
    });

    if (!result.trial) {
      throw trialNotFound(trialId);
    }

    return {
      trial: toTrial(result.trial),
      player: toPlayer(result.player),
    };
  }
}

export async function getTrialService(): Promise<TrialService> {
  return new TrialService(await getDatabaseClient());
}
