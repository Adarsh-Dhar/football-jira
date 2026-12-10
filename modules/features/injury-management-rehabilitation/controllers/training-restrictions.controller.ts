import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getTrainingRestrictionService } from "../services/index.ts";
import type {
  CreateTrainingRestrictionInput,
  TrainingRestrictionListQuery,
  UpdateTrainingRestrictionInput,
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
    const service = await getTrainingRestrictionService();
    const result = await service.list(
      clubId,
      req.query as unknown as TrainingRestrictionListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrainingRestrictionService();
    const trainingRestriction = await service.create(
      clubId,
      actorId,
      req.body as CreateTrainingRestrictionInput,
      req.requestId,
    );
    res.status(201).json({ data: trainingRestriction });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTrainingRestrictionService();
    const trainingRestriction = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: trainingRestriction });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrainingRestrictionService();
    const trainingRestriction = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateTrainingRestrictionInput,
    );
    res.json({ data: trainingRestriction });
  },
};
