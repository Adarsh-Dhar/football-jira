import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getKickoffChangeService } from "../services/index.ts";
import type {
  CreateKickoffChangeInput,
  KickoffChangeListQuery,
  UpdateKickoffChangeInput,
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
    const service = await getKickoffChangeService();
    const result = await service.list(
      clubId,
      req.query as unknown as KickoffChangeListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getKickoffChangeService();
    const change = await service.create(
      clubId,
      actorId,
      req.body as CreateKickoffChangeInput,
      req.requestId,
    );
    res.status(201).json({ data: change });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getKickoffChangeService();
    const change = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: change });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getKickoffChangeService();
    const change = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateKickoffChangeInput,
      req.requestId,
    );
    res.json({ data: change });
  },
};
