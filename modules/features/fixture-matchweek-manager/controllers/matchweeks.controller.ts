import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getMatchweekService } from "../services/index.ts";
import type {
  CreateMatchweekInput,
  MatchweekListQuery,
  UpdateMatchweekInput,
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
    const service = await getMatchweekService();
    const result = await service.list(
      clubId,
      req.query as unknown as MatchweekListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchweekService();
    const matchweek = await service.create(
      clubId,
      actorId,
      req.body as CreateMatchweekInput,
      req.requestId,
    );
    res.status(201).json({ data: matchweek });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMatchweekService();
    const matchweek = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: matchweek });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchweekService();
    const matchweek = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateMatchweekInput,
    );
    res.json({ data: matchweek });
  },
};
