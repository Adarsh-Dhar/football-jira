import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getAffectedModuleService } from "../services/index.ts";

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
    const service = await getAffectedModuleService();
    const result = await service.list(clubId, req.query);
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAffectedModuleService();
    const module = await service.create(
      clubId,
      actorId,
      req.body,
    );
    res.status(201).json({ data: module });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAffectedModuleService();
    const module = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: module });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAffectedModuleService();
    const module = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body,
    );
    res.json({ data: module });
  },
};
