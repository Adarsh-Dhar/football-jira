import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getTrainingGroupService,
} from "../services/index.ts";
import type {
  TrainingGroupListQuery,
  CreateTrainingGroupInput,
  UpdateTrainingGroupInput,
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
    const service = await getTrainingGroupService();
    const result = await service.list(
      clubId,
      req.query as unknown as TrainingGroupListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrainingGroupService();
    const group = await service.create(
      clubId,
      actorId,
      req.body as CreateTrainingGroupInput,
      req.requestId,
    );
    res.status(201).json({ data: group });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTrainingGroupService();
    const group = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: group });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrainingGroupService();
    const group = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateTrainingGroupInput,
    );
    res.json({ data: group });
  },
};
