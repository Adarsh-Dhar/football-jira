import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getTreatmentPlanService } from "../services/index.ts";
import type {
  CreateTreatmentPlanInput,
  TreatmentPlanListQuery,
  UpdateTreatmentPlanInput,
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
    const service = await getTreatmentPlanService();
    const result = await service.list(
      clubId,
      req.query as unknown as TreatmentPlanListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTreatmentPlanService();
    const treatmentPlan = await service.create(
      clubId,
      actorId,
      req.body as CreateTreatmentPlanInput,
      req.requestId,
    );
    res.status(201).json({ data: treatmentPlan });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getTreatmentPlanService();
    const treatmentPlan = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: treatmentPlan });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getTreatmentPlanService();
    const treatmentPlan = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateTreatmentPlanInput,
    );
    res.json({ data: treatmentPlan });
  },
};
