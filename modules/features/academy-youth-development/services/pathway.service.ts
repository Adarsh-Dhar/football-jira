import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  invalidPathwayStage,
  invalidPathwayTransition,
  pathwayApprovalMissing,
  playerNotFound,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import {
  createPathwayEvent,
  createPlayerEvent,
} from "../events/index.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import {
  PathwayRepository,
  toPathway,
  toTransition,
  type PathwayStage,
} from "../repositories/pathway.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const TRANSITION_STATUSES = [
  "proposed",
  "approved",
  "rejected",
  "completed",
  "cancelled",
] as const;

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  aggregateType: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType,
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function stageName(
  stages: PathwayStage[],
  stageId: string,
): string | undefined {
  return stages.find((s) => s.id === stageId)?.name;
}

export interface PathwayListQuery {
  page?: number;
  limit?: number;
}

export interface CreatePathwayInput {
  name: string;
  description?: string;
}

export interface CreateStageInput {
  name: string;
  order: number;
  minAge?: number;
  criteria?: string;
}

export interface RequestTransitionInput {
  playerId: string;
  toStageId: string;
  notes?: string;
}

export interface TransitionDecisionInput {
  decision: "approved" | "rejected";
  notes?: string;
}

export class PathwayService {
  private readonly pathways: PathwayRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.pathways = new PathwayRepository(db);
    this.players = new PlayerRepository(db);
  }

  async list(clubId: string, query: PathwayListQuery) {
    const { rows, total } = await this.pathways.listPathways(
      clubId,
      {
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    );

    return {
      data: rows.map(toPathway),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async get(clubId: string, pathwayId: string) {
    const row = await this.pathways.findPathwayById(
      clubId,
      pathwayId,
    );
    if (!row) {
      throw new HttpError(404, "Pathway not found", {
        code: "not_found",
        details: { pathwayId },
      });
    }
    return toPathway(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreatePathwayInput,
    correlationId?: string,
  ) {
    const duplicate = await this.pathways.findPathwayByName(
      clubId,
      input.name,
    );
    if (duplicate) {
      throw new HttpError(
        409,
        "A pathway with this name already exists",
        { code: "conflict", details: { pathwayId: duplicate.id } },
      );
    }

    const pathway = await withTransaction(this.db, async (tx) => {
      const repo = new PathwayRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.createPathway({
        clubId,
        name: input.name,
        description: input.description,
      });

      await outbox.append(
        createPathwayEvent(
          "created",
          toPathway(row),
          domainEventMeta(
            clubId,
            actorId,
            row.id,
            "pathway",
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toPathway(pathway);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    pathwayId: string,
    fields: Partial<CreatePathwayInput> & { active?: boolean },
  ) {
    const existing = await this.pathways.findPathwayById(
      clubId,
      pathwayId,
    );
    if (!existing) {
      throw new HttpError(404, "Pathway not found", {
        code: "not_found",
        details: { pathwayId },
      });
    }

    if (fields.name !== undefined && fields.name !== existing.name) {
      const duplicate = await this.pathways.findPathwayByName(
        clubId,
        fields.name,
      );
      if (duplicate && duplicate.id !== pathwayId) {
        throw new HttpError(
          409,
          "A pathway with this name already exists",
          { code: "conflict", details: { pathwayId: duplicate.id } },
        );
      }
    }

    const updated = await this.pathways.updatePathway(
      clubId,
      pathwayId,
      fields,
    );
    if (!updated) {
      throw new HttpError(404, "Pathway not found", {
        code: "not_found",
        details: { pathwayId },
      });
    }

    await new EventOutboxWriter(this.db).append(
      createPathwayEvent(
        "created",
        { pathwayId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, pathwayId, "pathway"),
      ),
    );

    return toPathway(updated);
  }

  async createStage(
    clubId: string,
    actorId: string | undefined,
    pathwayId: string,
    input: CreateStageInput,
  ) {
    const pathway = await this.pathways.findPathwayById(
      clubId,
      pathwayId,
    );
    if (!pathway) {
      throw new HttpError(404, "Pathway not found", {
        code: "not_found",
        details: { pathwayId },
      });
    }

    const stages = toPathway(pathway).stages;
    if (stages.some((s) => s.order === input.order)) {
      throw new HttpError(
        400,
        `A stage with order ${input.order} already exists`,
        { code: "validation_error" },
      );
    }

    const updated = await this.pathways.addStage(
      clubId,
      pathwayId,
      {
        name: input.name,
        order: input.order,
        minAge: input.minAge,
        criteria: input.criteria,
      },
    );
    if (!updated) {
      throw new HttpError(404, "Pathway not found", {
        code: "not_found",
        details: { pathwayId },
      });
    }

    await new EventOutboxWriter(this.db).append(
      createPathwayEvent(
        "created",
        { pathwayId, stage: input },
        domainEventMeta(clubId, actorId, pathwayId, "pathway"),
      ),
    );

    return toPathway(updated);
  }

  async updateStage(
    clubId: string,
    actorId: string | undefined,
    pathwayId: string,
    stageId: string,
    fields: Partial<CreateStageInput>,
  ) {
    const pathway = await this.pathways.findPathwayById(
      clubId,
      pathwayId,
    );
    if (!pathway) {
      throw new HttpError(404, "Pathway not found", {
        code: "not_found",
        details: { pathwayId },
      });
    }

    const updated = await this.pathways.updateStage(
      clubId,
      pathwayId,
      stageId,
      fields,
    );
    if (!updated) {
      throw invalidPathwayStage(stageId);
    }

    await new EventOutboxWriter(this.db).append(
      createPathwayEvent(
        "created",
        { pathwayId, stageId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, pathwayId, "pathway"),
      ),
    );

    return toPathway(updated);
  }

  /**
   * Current progression for a player: for every pathway the
   * club has defined, the stage the player last reached via
   * an approved/completed transition (or null when they have
   * not started), plus the full transition history.
   */
  async getPlayerProgression(clubId: string, playerId: string) {
    const player = await this.players.findById(clubId, playerId);
    if (!player) {
      throw playerNotFound(playerId);
    }

    const [pathwaysResult, transitions] = await Promise.all([
      this.pathways.listPathways(clubId, {
        page: 1,
        limit: 100,
        activeOnly: true,
      }),
      this.pathways.listTransitionsForPlayer(clubId, playerId),
    ]);

    const pathways = pathwaysResult.rows.map((row) => {
      const pathway = toPathway(row);
      const playerTransitions = transitions
        .filter((t) => t.pathway_id === row.id)
        .map(toTransition);

      const reached = [...playerTransitions]
        .reverse()
        .find((t) =>
          ["approved", "completed"].includes(t.status),
        );

      const currentStageId = reached?.toStage;
      const currentStage = currentStageId
        ? pathway.stages.find((s) => s.id === currentStageId)
        : undefined;

      return {
        pathwayId: pathway.id,
        pathwayName: pathway.name,
        currentStageId: currentStageId ?? null,
        currentStageName: currentStage?.name ?? null,
        nextStage:
          currentStage
            ? (pathway.stages.find(
                (s) => s.order === currentStage.order + 1,
              ) ?? null)
            : (pathway.stages[0] ?? null),
        transitions: playerTransitions,
      };
    });

    return {
      playerId,
      pathways,
    };
  }

  async getTransitionHistory(clubId: string, playerId: string) {
    const player = await this.players.findById(clubId, playerId);
    if (!player) {
      throw playerNotFound(playerId);
    }

    const rows = await this.pathways.listTransitionsForPlayer(
      clubId,
      playerId,
    );
    return rows.map(toTransition);
  }

  async requestTransition(
    clubId: string,
    actorId: string | undefined,
    input: RequestTransitionInput,
    correlationId?: string,
  ) {
    const player = await this.players.findById(
      clubId,
      input.playerId,
    );
    if (!player) {
      throw playerNotFound(input.playerId);
    }

    const owner = await this.pathways.findStageOwner(
      clubId,
      input.toStageId,
    );
    if (!owner) {
      throw invalidPathwayStage(input.toStageId);
    }

    // Current stage = destination of the most recent
    // approved/completed transition within this pathway.
    const history = await this.pathways.listTransitionsForPlayer(
      clubId,
      input.playerId,
    );
    const current = history
      .filter(
        (t) =>
          t.pathway_id === owner.pathway.id &&
          ["approved", "completed"].includes(t.status),
      )
      .sort(
        (a, b) =>
          new Date(String(b.created_at)).getTime() -
          new Date(String(a.created_at)).getTime(),
      )[0];

    if (current?.to_stage === input.toStageId) {
      throw invalidPathwayTransition(
        current.to_stage,
        input.toStageId,
      );
    }

    const transition = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new PathwayRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.createTransition({
          clubId,
          playerId: input.playerId,
          pathwayId: owner.pathway.id,
          fromStage: current?.to_stage ?? "unassigned",
          toStage: input.toStageId,
          rationale: input.notes,
          recommendedBy: actorId,
        });

        await outbox.append(
          createPathwayEvent(
            "transitionProposed",
            {
              ...toTransition(row),
              toStageName: stageName(
                toPathway(owner.pathway).stages,
                input.toStageId,
              ),
            },
            domainEventMeta(
              clubId,
              actorId,
              row.id,
              "pathway_transition",
              correlationId,
            ),
          ),
        );
        return row;
      },
    );

    return toTransition(transition);
  }

  async decideTransition(
    clubId: string,
    actorId: string | undefined,
    transitionId: string,
    input: TransitionDecisionInput,
    correlationId?: string,
  ) {
    const existing = await this.pathways.findTransitionById(
      clubId,
      transitionId,
    );
    if (!existing) {
      throw new HttpError(404, "Transition not found", {
        code: "not_found",
        details: { transitionId },
      });
    }
    if (existing.status !== "proposed") {
      throw invalidPathwayTransition(
        existing.status,
        input.decision,
      );
    }

    const approved = input.decision === "approved";
    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new PathwayRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.updateTransition(
        clubId,
        transitionId,
        {
          status: approved ? "approved" : "rejected",
          approvedBy: actorId,
          approvedAt: new Date().toISOString(),
          rationale: input.notes ?? existing.rationale ?? undefined,
        },
      );
      if (!row) {
        throw new HttpError(404, "Transition not found", {
          code: "not_found",
          details: { transitionId },
        });
      }

      await outbox.append(
        createPathwayEvent(
          approved
            ? "transitionApproved"
            : "transitionRejected",
          toTransition(row),
          domainEventMeta(
            clubId,
            actorId,
            row.id,
            "pathway_transition",
            correlationId,
          ),
        ),
      );

      if (approved) {
        // Cross-module contract: squads, contracts, medical and
        // onboarding consume academy.player.promoted. The payload
        // carries only what they need — ids, dates and the target
        // squad name — never safeguarding or welfare detail.
        const owner = await this.pathways.findStageOwner(
          clubId,
          row.to_stage,
        );
        await outbox.append(
          createPlayerEvent(
            "promoted",
            {
              playerId: row.player_id,
              transitionId: row.id,
              pathwayId: row.pathway_id ?? owner?.pathway.id ?? null,
              targetSquad:
                owner?.stage.name ?? row.to_stage,
              targetStageId: row.to_stage,
              promotedAt: new Date().toISOString(),
            },
            {
              clubId,
              aggregateType: "player",
              aggregateId: row.player_id,
              correlationId: correlationId ?? randomUUID(),
              actorId,
            },
          ),
        );
      }
      return row;
    });

    return toTransition(updated);
  }

  async approveTransition(
    clubId: string,
    actorId: string | undefined,
    transitionId: string,
    input: TransitionDecisionInput,
    correlationId?: string,
  ) {
    if (input.decision !== "approved") {
      throw pathwayApprovalMissing({
        expected: "approved",
        received: input.decision,
      });
    }
    return this.decideTransition(
      clubId,
      actorId,
      transitionId,
      { ...input, decision: "approved" },
      correlationId,
    );
  }

  async rejectTransition(
    clubId: string,
    actorId: string | undefined,
    transitionId: string,
    input: TransitionDecisionInput,
    correlationId?: string,
  ) {
    return this.decideTransition(
      clubId,
      actorId,
      transitionId,
      { ...input, decision: "rejected" },
      correlationId,
    );
  }
}

export async function getPathwayService(): Promise<PathwayService> {
  return new PathwayService(await getDatabaseClient());
}
