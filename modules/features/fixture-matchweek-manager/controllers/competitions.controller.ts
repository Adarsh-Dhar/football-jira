import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getCompetitionService,
} from "../services/index.ts";
import type {
  CompetitionListQuery,
  CreateCompetitionInput,
  UpdateCompetitionInput,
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

export const controller = {
  async list(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCompetitionService();
    const result = await service.list(
      clubId,
      req.query as unknown as CompetitionListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCompetitionService();
    const competition = await service.create(
      clubId,
      actorId,
      req.body as CreateCompetitionInput,
      req.requestId,
    );
    res.status(201).json({ data: competition });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getCompetitionService();
    const competition = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: competition });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getCompetitionService();
    const competition = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateCompetitionInput,
    );
    res.json({ data: competition });
  },
};
