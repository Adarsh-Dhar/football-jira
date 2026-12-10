import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getMilestoneService } from "../services/index.ts";
import type {
  CreateMilestoneInput,
  MilestoneListQuery,
  UpdateMilestoneInput,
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
    const service = await getMilestoneService();
    const result = await service.list(
      clubId,
      req.query as unknown as MilestoneListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMilestoneService();
    const milestone = await service.create(
      clubId,
      actorId,
      req.body as CreateMilestoneInput,
      req.requestId,
    );
    res.status(201).json({ data: milestone });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getMilestoneService();
    const milestone = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: milestone });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getMilestoneService();
    const milestone = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateMilestoneInput,
    );
    res.json({ data: milestone });
  },
};
