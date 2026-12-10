import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getMatchdayCoverService } from "../services/index.ts";
import type {
  CreateMatchdayCoverInput,
  MatchdayCoverListQuery,
  UpdateMatchdayCoverInput,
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
    const service = await getMatchdayCoverService();
    const result = await service.list(
      clubId,
      req.query as unknown as MatchdayCoverListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchdayCoverService();
    const matchdayCover = await service.create(
      clubId,
      actorId,
      req.body as CreateMatchdayCoverInput,
      req.requestId,
    );
    res.status(201).json({ data: matchdayCover });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMatchdayCoverService();
    const matchdayCover = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: matchdayCover });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMatchdayCoverService();
    const matchdayCover = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateMatchdayCoverInput,
      req.requestId,
    );
    res.json({ data: matchdayCover });
  },
};
