import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getLineupService } from "../services/index.ts";
import type {
  CreateLineupInput,
  LineupListQuery,
  UpdateLineupInput,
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
    const service = await getLineupService();
    const result = await service.list(
      clubId,
      req.query as unknown as LineupListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getLineupService();
    const lineup = await service.create(
      clubId,
      actorId,
      req.body as CreateLineupInput,
      req.requestId,
    );
    res.status(201).json({ data: lineup });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getLineupService();
    const lineup = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: lineup });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getLineupService();
    const lineup = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateLineupInput,
      req.requestId,
    );
    res.json({ data: lineup });
  },

  async approve(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getLineupService();
    const lineup = await service.approve(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: lineup });
  },

  async reject(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getLineupService();
    const lineup = await service.reject(
      clubId,
      actorId,
      req.params.id as string,
      req.requestId,
    );
    res.json({ data: lineup });
  },
};
