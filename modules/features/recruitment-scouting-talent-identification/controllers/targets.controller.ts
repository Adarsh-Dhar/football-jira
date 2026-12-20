import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import { ScoutIntelligenceService } from "../services/scout-intelligence.service.ts";
import {
  getScoutObservationsService,
  getScoutVideosService,
  getTargetsService,
} from "../services/index.ts";
import type { ScoutingCaller } from "../services/scouting-assignments.service.ts";
import type {
  CreateTargetsInput,
  TargetsListQuery,
  UpdateTargetsInput,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return { clubId: req.clubId, actorId: req.auth?.userId };
}

function caller(req: Request): ScoutingCaller {
  return {
    userId: req.auth?.userId,
    permissions: req.auth?.permissions,
  };
}

export const controller = {

  async list(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getTargetsService();
        const result = await service.list(
          clubId,
          req.query as unknown as TargetsListQuery,
        );
        res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getTargetsService();
        const record = await service.create(
          clubId,
          actorId,
          req.body as CreateTargetsInput,
          req.requestId,
        );
        res.status(201).json({ data: record });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getTargetsService();
        const record = await service.get(
          clubId,
          req.params.id as string,
        );
        res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getTargetsService();
        const record = await service.update(
          clubId,
          actorId,
          req.params.id as string,
          req.body as UpdateTargetsInput,
          req.requestId,
        );
        res.json({ data: record });
  },

  async linkPlayer(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getTargetsService();
        const record = await service.linkPlayer(
          clubId,
          actorId,
          req.params.id as string,
          (req.body as { squadPlayerId: string }).squadPlayerId,
          req.requestId,
        );
        res.json({ data: record });
  },

  async observations(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getScoutObservationsService();
    const result = await service.listForTarget(
      clubId,
      req.params.id as string,
      caller(req),
    );
    res.json(result);
  },

  async videos(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getScoutVideosService();
    const result = await service.list(clubId, {
      targetId: req.params.id as string,
      page: 1,
      pageSize: 100,
    });
    res.json(result);
  },

  // Normalised external-provider statistics plus GPS performance
  // summaries for one recruit target. Provider stats keep their
  // source, competition, season and fetch timestamp so the UI can
  // never present them as scout ratings.
  async statistics(req: Request, res: Response) {
    const { clubId } = context(req);
    const db = await getDatabaseClient();
    const service = new ScoutIntelligenceService(db);
    const result = await service.getPlayerStatistics(
      clubId,
      req.params.id as string,
      caller(req),
    );
    res.json({ data: result });
  },
};
