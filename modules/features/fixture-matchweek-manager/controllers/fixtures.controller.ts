import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getFixtureService } from "../services/index.ts";
import type {
  CreateFixtureInput,
  FixtureListQuery,
  UpdateFixtureInput,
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
    const service = await getFixtureService();
    const result = await service.list(
      clubId,
      req.query as unknown as FixtureListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getFixtureService();
    const fixture = await service.create(
      clubId,
      actorId,
      req.body as CreateFixtureInput,
      req.requestId,
    );
    res.status(201).json({ data: fixture });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getFixtureService();
    const fixture = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: fixture });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getFixtureService();
    const fixture = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateFixtureInput,
      req.requestId,
    );
    res.json({ data: fixture });
  },
};
