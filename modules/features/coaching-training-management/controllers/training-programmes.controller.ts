import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getTrainingProgrammeService,
} from "../services/index.ts";
import type {
  TrainingProgrammeListQuery,
  CreateTrainingProgrammeInput,
  UpdateTrainingProgrammeInput,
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
    const service = await getTrainingProgrammeService();
    const result = await service.list(
      clubId,
      req.query as unknown as TrainingProgrammeListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrainingProgrammeService();
    const programme = await service.create(
      clubId,
      actorId,
      req.body as CreateTrainingProgrammeInput,
      req.requestId,
    );
    res.status(201).json({ data: programme });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTrainingProgrammeService();
    const programme = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: programme });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTrainingProgrammeService();
    const programme = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateTrainingProgrammeInput,
    );
    res.json({ data: programme });
  },
};
