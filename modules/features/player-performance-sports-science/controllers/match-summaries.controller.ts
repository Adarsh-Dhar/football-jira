import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getMatchSummaryService } from "../services/index.ts";
import type {
  MatchSummaryListQuery,
  CreateMatchSummaryInput,
  UpdateMatchSummaryInput,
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
    const service = await getMatchSummaryService();
    const result = await service.list(
      clubId,
      req.query as unknown as MatchSummaryListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchSummaryService();
    const entity = await service.create(
      clubId,
      actorId,
      req.body as CreateMatchSummaryInput,
      req.requestId,
    );
    res.status(201).json({ data: entity });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMatchSummaryService();
    const entity = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: entity });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchSummaryService();
    const entity = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateMatchSummaryInput,
    );
    res.json({ data: entity });
  },
};
