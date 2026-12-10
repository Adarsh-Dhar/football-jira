import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getReturnToTrainingService } from "../services/index.ts";
import type {
  CreateReturnToTrainingInput,
  ReturnToTrainingListQuery,
  UpdateReturnToTrainingInput,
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
    const service = await getReturnToTrainingService();
    const result = await service.list(
      clubId,
      req.query as unknown as ReturnToTrainingListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getReturnToTrainingService();
    const returnToTraining = await service.create(
      clubId,
      actorId,
      req.body as CreateReturnToTrainingInput,
      req.requestId,
    );
    res.status(201).json({ data: returnToTraining });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getReturnToTrainingService();
    const returnToTraining = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: returnToTraining });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getReturnToTrainingService();
    const returnToTraining = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateReturnToTrainingInput,
    );
    res.json({ data: returnToTraining });
  },
};
