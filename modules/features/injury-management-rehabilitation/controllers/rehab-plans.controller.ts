import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getRehabPlanService } from "../services/index.ts";
import type {
  CreateRehabPlanInput,
  RehabPlanListQuery,
  UpdateRehabPlanInput,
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
    const service = await getRehabPlanService();
    const result = await service.list(
      clubId,
      req.query as unknown as RehabPlanListQuery,
    );
    res.json(result);
  },

  async create(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRehabPlanService();
    const rehabPlan = await service.create(
      clubId,
      actorId,
      req.body as CreateRehabPlanInput,
      req.requestId,
    );
    res.status(201).json({ data: rehabPlan });
  },

  async get(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getRehabPlanService();
    const rehabPlan = await service.get(
      clubId,
      req.params.id as string,
    );
    res.json({ data: rehabPlan });
  },

  async update(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getRehabPlanService();
    const rehabPlan = await service.update(
      clubId,
      actorId,
      req.params.id as string,
      req.body as UpdateRehabPlanInput,
    );
    res.json({ data: rehabPlan });
  },
};
