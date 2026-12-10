import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getTrainingCoursesService } from "../services/index.ts";
import type {
  CreateTrainingCoursesInput,
  TrainingCoursesListQuery,
  UpdateTrainingCoursesInput,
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
        const service = await getTrainingCoursesService();
        const result = await service.list(
          clubId,
          req.query as unknown as TrainingCoursesListQuery,
        );
        res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getTrainingCoursesService();
        const record = await service.create(
          clubId,
          actorId,
          req.body as CreateTrainingCoursesInput,
          req.requestId,
        );
        res.status(201).json({ data: record });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
        const service = await getTrainingCoursesService();
        const record = await service.get(
          clubId,
          req.params.id as string,
        );
        res.json({ data: record });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
        const service = await getTrainingCoursesService();
        const record = await service.update(
          clubId,
          actorId,
          req.params.id as string,
          req.body as UpdateTrainingCoursesInput,
          req.requestId,
        );
        res.json({ data: record });
  },
};
